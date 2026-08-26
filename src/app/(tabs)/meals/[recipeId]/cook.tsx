import { Ionicons } from '@expo/vector-icons';
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  View,
  useColorScheme,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { GlassSurface } from '@/components/ui/glass-surface';
import { RestTimer } from '@/components/ui/rest-timer';
import { StepProgress } from '@/components/ui/step-progress';
import { useMediaPicker } from '@/hooks/use-media-picker';
import { useRecipe, useRecipeSteps, useUpdateRecipeStepMedia } from '@/hooks/use-recipes';
import { useSignedUrl } from '@/hooks/use-signed-url';
import { invokeEdgeFunction } from '@/lib/edge-functions';
import { cookStepFallbackImages } from '@/lib/images';
import { MAX_CONTENT_WIDTH } from '@/lib/layout';
import { uploadBase64ToBucket, uploadToBucket } from '@/lib/storage';
import { themeColors } from '@/lib/theme-colors';
import { useSession } from '@/context/session-context';
import type { Tables } from '@/types/database.types';

// Explicit numeric style (not just className) for width/height -- a
// require()'d local image carries its own intrinsic width/height, and on
// web that wins over class-based sizing, leaving the image unconstrained.
// An inline style always wins regardless of platform.
const STEP_IMAGE_STYLE = { height: 256, width: '100%' as const, borderRadius: 16 };

function StepPhoto({ path }: { path: string }) {
  const signedUrl = useSignedUrl('recipe-photos', path);
  if (!signedUrl.data) return null;
  return <Image source={{ uri: signedUrl.data }} style={STEP_IMAGE_STYLE} resizeMode="cover" />;
}

function StepFallbackPhoto({ index }: { index: number }) {
  const source = cookStepFallbackImages[index % cookStepFallbackImages.length];
  return <Image source={source} style={STEP_IMAGE_STYLE} resizeMode="cover" />;
}

function StepVideoPlayer({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
  });
  return (
    <VideoView
      player={player}
      style={{ width: '100%', height: 220, borderRadius: 16 }}
      allowsFullscreen
      nativeControls
    />
  );
}

function StepVideo({ path }: { path: string }) {
  const signedUrl = useSignedUrl('recipe-videos', path);
  if (!signedUrl.data) return null;
  return <StepVideoPlayer uri={signedUrl.data} />;
}

// A small circular glass control, used for both the back-navigation button
// and each per-step media action -- "full control in the circle section"
// means these live directly on top of the step image, not buried in a
// separate edit screen.
function CircleButton({
  icon,
  onPress,
  disabled,
  loading,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? themeColors.dark : themeColors.light;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      className="h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-glass-border dark:border-glass-border-dark"
      style={{ opacity: disabled ? 0.4 : 1 }}
    >
      <GlassSurface
        intensity={50}
        backgroundColor="rgba(255,255,255,0.06)"
        className="h-11 w-11 items-center justify-center"
      >
        {loading ? (
          <ActivityIndicator size="small" color={colors.text} />
        ) : (
          <Ionicons name={icon} size={18} color={colors.text} />
        )}
      </GlassSurface>
    </Pressable>
  );
}

type RecipeStep = Tables<'recipe_steps'>;

function StepMedia({
  step,
  index,
  recipeTitle,
}: {
  step: RecipeStep;
  index: number;
  recipeTitle: string;
}) {
  const { session } = useSession();
  const { pickFromLibrary } = useMediaPicker();
  const updateMedia = useUpdateRecipeStepMedia();
  const [busy, setBusy] = useState<'photo' | 'video' | 'ai' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handlePhoto() {
    if (!session) return;
    setError(null);
    const picked = await pickFromLibrary({ mediaType: 'images' });
    if (!picked) return;
    setBusy('photo');
    try {
      const path = `${session.user.id}/step-photo-${Date.now()}.jpg`;
      await uploadToBucket('recipe-photos', path, picked.uri, picked.mimeType);
      await updateMedia.mutateAsync({
        stepId: step.id,
        recipeId: step.recipe_id,
        photoUrl: path,
        videoUrl: null,
      });
    } catch {
      setError("Couldn't upload that photo. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function handleVideo() {
    if (!session) return;
    setError(null);
    const picked = await pickFromLibrary({ mediaType: 'videos' });
    if (!picked) return;
    setBusy('video');
    try {
      const path = `${session.user.id}/step-video-${Date.now()}.mp4`;
      await uploadToBucket('recipe-videos', path, picked.uri, picked.mimeType);
      await updateMedia.mutateAsync({
        stepId: step.id,
        recipeId: step.recipe_id,
        photoUrl: null,
        videoUrl: path,
      });
    } catch {
      setError("Couldn't upload that video. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function handleGenerateAI() {
    if (!session) return;
    setError(null);
    setBusy('ai');
    try {
      const result = await invokeEdgeFunction<{
        ok: true;
        imageBase64: string;
        mimeType: string;
      }>('generate-step-image', { recipeTitle, stepText: step.step_text });
      const path = `${session.user.id}/step-photo-${Date.now()}.png`;
      await uploadBase64ToBucket('recipe-photos', path, result.imageBase64, result.mimeType);
      await updateMedia.mutateAsync({
        stepId: step.id,
        recipeId: step.recipe_id,
        photoUrl: path,
        videoUrl: null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't generate an image.");
    } finally {
      setBusy(null);
    }
  }

  async function handleRemove() {
    setError(null);
    try {
      await updateMedia.mutateAsync({
        stepId: step.id,
        recipeId: step.recipe_id,
        photoUrl: null,
        videoUrl: null,
      });
    } catch {
      setError("Couldn't remove that media. Please try again.");
    }
  }

  return (
    <View className="gap-2">
      <View>
        {step.video_url ? (
          <StepVideo path={step.video_url} />
        ) : step.photo_url ? (
          <StepPhoto path={step.photo_url} />
        ) : (
          <StepFallbackPhoto index={index} />
        )}
        <View className="absolute bottom-3 right-3 flex-row gap-2">
          <CircleButton icon="image" onPress={handlePhoto} loading={busy === 'photo'} />
          <CircleButton icon="videocam" onPress={handleVideo} loading={busy === 'video'} />
          <CircleButton icon="sparkles" onPress={handleGenerateAI} loading={busy === 'ai'} />
          {step.photo_url || step.video_url ? (
            <CircleButton icon="trash" onPress={handleRemove} />
          ) : null}
        </View>
      </View>
      {error ? <Text className="text-xs text-danger dark:text-danger-dark">{error}</Text> : null}
    </View>
  );
}

export default function CookMode() {
  useKeepAwake();
  const { recipeId } = useLocalSearchParams<{ recipeId: string }>();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? themeColors.dark : themeColors.light;
  const { width } = useWindowDimensions();
  const isWide = width > MAX_CONTENT_WIDTH;
  const recipe = useRecipe(recipeId);
  const steps = useRecipeSteps(recipeId);

  const [currentIndex, setCurrentIndex] = useState(0);

  if (recipe.isLoading || steps.isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background dark:bg-background-dark">
        <ActivityIndicator />
      </SafeAreaView>
    );
  }

  if (recipe.error || steps.error || !steps.data || steps.data.length === 0) {
    return (
      <SafeAreaView className="flex-1 justify-center bg-background dark:bg-background-dark px-4">
        <ErrorState message="Couldn't load this recipe's steps." onRetry={() => router.back()} />
      </SafeAreaView>
    );
  }

  const step = steps.data[currentIndex];
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === steps.data.length - 1;

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-background-dark">
      <View
        className="flex-1"
        style={
          isWide ? { maxWidth: MAX_CONTENT_WIDTH, width: '100%', alignSelf: 'center' } : undefined
        }
      >
        <View className="flex-row items-center justify-between px-4 pt-2">
          <Text className="text-lg font-bold text-text dark:text-text-dark" numberOfLines={1}>
            {recipe.data?.title}
          </Text>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="close" size={28} color={colors.textMuted} />
          </Pressable>
        </View>

        <View className="flex-1 gap-4 px-4 pt-4">
          <StepProgress current={currentIndex + 1} total={steps.data.length} />

          <StepMedia step={step} index={currentIndex} recipeTitle={recipe.data?.title ?? ''} />

          <Text className="text-2xl leading-relaxed text-text dark:text-text-dark">
            {step.step_text}
          </Text>

          {step.duration_seconds ? (
            <RestTimer durationSeconds={step.duration_seconds} startLabel="Start timer" />
          ) : null}
        </View>

        <View className="flex-row items-center gap-3 p-4">
          <CircleButton
            icon="chevron-back"
            onPress={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            disabled={isFirst}
          />
          <View className="flex-1">
            {isLast ? (
              <Button label="Done" onPress={() => router.back()} />
            ) : (
              <Button label="Next" onPress={() => setCurrentIndex((i) => i + 1)} />
            )}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
