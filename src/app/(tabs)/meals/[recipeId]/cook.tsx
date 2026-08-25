import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { RestTimer } from '@/components/ui/rest-timer';
import { StepProgress } from '@/components/ui/step-progress';
import { useRecipe, useRecipeSteps } from '@/hooks/use-recipes';
import { useSignedUrl } from '@/hooks/use-signed-url';
import { cookStepFallbackImages } from '@/lib/images';
import { themeColors } from '@/lib/theme-colors';

function StepPhoto({ path }: { path: string }) {
  const signedUrl = useSignedUrl('recipe-photos', path);
  if (!signedUrl.data) return null;
  return (
    <Image
      source={{ uri: signedUrl.data }}
      className="h-56 w-full rounded-2xl"
      resizeMode="cover"
    />
  );
}

function StepFallbackPhoto({ index }: { index: number }) {
  const source = cookStepFallbackImages[index % cookStepFallbackImages.length];
  return <Image source={source} className="h-56 w-full rounded-2xl" resizeMode="cover" />;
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

export default function CookMode() {
  useKeepAwake();
  const { recipeId } = useLocalSearchParams<{ recipeId: string }>();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? themeColors.dark : themeColors.light;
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

        {step.video_url ? (
          <StepVideo path={step.video_url} />
        ) : step.photo_url ? (
          <StepPhoto path={step.photo_url} />
        ) : (
          <StepFallbackPhoto index={currentIndex} />
        )}

        <Text className="text-2xl leading-relaxed text-text dark:text-text-dark">
          {step.step_text}
        </Text>

        {step.duration_seconds ? (
          <RestTimer durationSeconds={step.duration_seconds} startLabel="Start timer" />
        ) : null}
      </View>

      <View className="flex-row items-center gap-3 p-4">
        <Pressable
          onPress={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          disabled={isFirst}
          className="h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-glass-border dark:border-glass-border-dark"
          style={{ opacity: isFirst ? 0.4 : 1 }}
        >
          <BlurView
            intensity={40}
            tint="dark"
            className="h-14 w-14 items-center justify-center bg-glass-tint dark:bg-glass-tint-dark"
          >
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </BlurView>
        </Pressable>
        <View className="flex-1">
          {isLast ? (
            <Button label="Done" onPress={() => router.back()} />
          ) : (
            <Button label="Next" onPress={() => setCurrentIndex((i) => i + 1)} />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
