import { useState } from 'react';
import { ActivityIndicator, Image, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import {
  useHeroImageOverrides,
  useHeroImageSource,
  useUpdateHeroImageOverrides,
  type HeroImageKey,
} from '@/hooks/use-app-images';
import { useMediaPicker } from '@/hooks/use-media-picker';
import { useProfile } from '@/hooks/use-profile';
import { uploadToBucket } from '@/lib/storage';

const SLOTS: { key: HeroImageKey; label: string; description: string }[] = [
  { key: 'auth', label: 'Sign in / Sign up', description: 'Background behind the login screens.' },
  { key: 'today', label: 'Today', description: 'Banner at the top of the Today tab.' },
  { key: 'meals', label: 'Meals', description: 'Banner at the top of the Meals tab.' },
  { key: 'workouts', label: 'Workouts', description: 'Banner at the top of the Workouts tab.' },
  { key: 'coach', label: 'Coach', description: 'Banner at the top of the Coach tab.' },
];

function SlotRow({
  slotKey,
  label,
  description,
  hasOverride,
  uploading,
  onChangePhoto,
  onReset,
}: {
  slotKey: HeroImageKey;
  label: string;
  description: string;
  hasOverride: boolean;
  uploading: boolean;
  onChangePhoto: () => void;
  onReset: () => void;
}) {
  const source = useHeroImageSource(slotKey);

  return (
    <Card className="gap-3">
      <View className="flex-row items-center gap-3">
        <Image source={source} className="h-16 w-16 rounded-2xl" resizeMode="cover" />
        <View className="flex-1">
          <Text className="text-base font-semibold text-text dark:text-text-dark">{label}</Text>
          <Text className="text-sm text-text-muted dark:text-text-muted-dark">{description}</Text>
        </View>
      </View>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <Button
            label="Change photo"
            variant="secondary"
            onPress={onChangePhoto}
            loading={uploading}
          />
        </View>
        {hasOverride ? (
          <View className="flex-1">
            <Button
              label="Reset to default"
              variant="secondary"
              onPress={onReset}
              disabled={uploading}
            />
          </View>
        ) : null}
      </View>
    </Card>
  );
}

export default function AppearanceAdmin() {
  const profile = useProfile();
  const overrides = useHeroImageOverrides();
  const updateOverrides = useUpdateHeroImageOverrides();
  const { pickFromLibrary } = useMediaPicker();

  const [uploadingKey, setUploadingKey] = useState<HeroImageKey | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function saveOverrides(next: Record<string, string>) {
    await updateOverrides.mutateAsync({
      value: next,
      description: 'Hero/widget background image overrides.',
      currentRowId: overrides.data?.id ?? null,
    });
  }

  async function handleChangePhoto(key: HeroImageKey) {
    setError(null);
    const picked = await pickFromLibrary();
    if (!picked) return;

    setUploadingKey(key);
    try {
      // A unique path per upload (rather than overwriting the same path)
      // sidesteps client/CDN image caching showing the old photo after a
      // change -- the public URL for a brand-new path has never been cached.
      const path = `hero-${key}-${Date.now()}.jpg`;
      await uploadToBucket('app-images', path, picked.uri, picked.mimeType);
      await saveOverrides({ ...overrides.data?.value, [key]: path });
    } catch {
      setError("Couldn't upload that photo. Please try again.");
    } finally {
      setUploadingKey(null);
    }
  }

  async function handleReset(key: HeroImageKey) {
    setError(null);
    const next = { ...overrides.data?.value };
    delete next[key];
    try {
      await saveOverrides(next);
    } catch {
      setError("Couldn't reset that photo. Please try again.");
    }
  }

  if (profile.isLoading || overrides.isLoading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (profile.error || profile.data?.role !== 'admin') {
    return (
      <Screen>
        <ErrorState
          message={profile.error ? "Couldn't load your profile." : 'Admins only.'}
          onRetry={profile.error ? () => profile.refetch() : undefined}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
        <View className="gap-1">
          <Text className="text-2xl font-bold text-text dark:text-text-dark">Appearance</Text>
          <Text className="text-sm text-text-muted dark:text-text-muted-dark">
            Replace the background photo shown on each tab. Changes apply for every user.
          </Text>
        </View>

        {error ? <Text className="text-sm text-danger dark:text-danger-dark">{error}</Text> : null}

        {SLOTS.map((slot) => (
          <SlotRow
            key={slot.key}
            slotKey={slot.key}
            label={slot.label}
            description={slot.description}
            hasOverride={!!overrides.data?.value[slot.key]}
            uploading={uploadingKey === slot.key}
            onChangePhoto={() => handleChangePhoto(slot.key)}
            onReset={() => handleReset(slot.key)}
          />
        ))}
      </ScrollView>
    </Screen>
  );
}
