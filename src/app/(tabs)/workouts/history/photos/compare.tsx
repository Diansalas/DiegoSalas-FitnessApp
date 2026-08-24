import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native';

import { Chip } from '@/components/ui/chip';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useProgressPhotos } from '@/hooks/use-progress-photos';
import { useSignedUrl } from '@/hooks/use-signed-url';

function ComparisonImage({ path, label }: { path: string; label: string }) {
  const signedUrl = useSignedUrl('progress-photos', path);
  return (
    <View className="flex-1 gap-2">
      <Text className="text-center text-sm font-medium text-text dark:text-text-dark">{label}</Text>
      {signedUrl.data ? (
        <Image
          source={{ uri: signedUrl.data }}
          // NativeWind can't reliably translate an arbitrary aspect-ratio
          // class (aspect-[3/4]) to React Native's numeric aspectRatio style
          // -- it was resolving to an invalid value, collapsing the image to
          // zero height (a blank box). Use a plain numeric style instead.
          style={{ width: '100%', aspectRatio: 3 / 4 }}
          className="rounded-xl"
        />
      ) : (
        <View
          style={{ width: '100%', aspectRatio: 3 / 4 }}
          className="rounded-xl bg-surface dark:bg-surface-dark"
        />
      )}
    </View>
  );
}

export default function ComparePhotos() {
  const photos = useProgressPhotos();
  const [beforeId, setBeforeId] = useState<string | null>(null);
  const [afterId, setAfterId] = useState<string | null>(null);
  const [pickingFor, setPickingFor] = useState<'before' | 'after'>('before');

  if (photos.isLoading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (photos.error || !photos.data) {
    return (
      <Screen>
        <ErrorState message="Couldn't load your photos." onRetry={() => photos.refetch()} />
      </Screen>
    );
  }

  const beforePhoto = photos.data.find((p) => p.id === beforeId);
  const afterPhoto = photos.data.find((p) => p.id === afterId);

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
        {beforePhoto || afterPhoto ? (
          <View className="flex-row gap-3">
            {beforePhoto ? <ComparisonImage path={beforePhoto.photo_path} label="Before" /> : null}
            {afterPhoto ? <ComparisonImage path={afterPhoto.photo_path} label="After" /> : null}
          </View>
        ) : null}

        <View className="flex-row gap-2">
          <Chip
            label="Picking: Before"
            variant={pickingFor === 'before' ? 'selected' : 'default'}
            onPress={() => setPickingFor('before')}
          />
          <Chip
            label="Picking: After"
            variant={pickingFor === 'after' ? 'selected' : 'default'}
            onPress={() => setPickingFor('after')}
          />
        </View>

        <View className="flex-row flex-wrap gap-3">
          {photos.data.map((photo) => {
            const isSelected = photo.id === beforeId || photo.id === afterId;
            return (
              <PhotoOption
                key={photo.id}
                path={photo.photo_path}
                takenAt={photo.taken_at}
                selected={isSelected}
                onPress={() =>
                  pickingFor === 'before' ? setBeforeId(photo.id) : setAfterId(photo.id)
                }
              />
            );
          })}
        </View>
      </ScrollView>
    </Screen>
  );
}

function PhotoOption({
  path,
  takenAt,
  selected,
  onPress,
}: {
  path: string;
  takenAt: string;
  selected: boolean;
  onPress: () => void;
}) {
  const signedUrl = useSignedUrl('progress-photos', path);
  return (
    <Pressable onPress={onPress} className="gap-1">
      {signedUrl.data ? (
        <Image
          source={{ uri: signedUrl.data }}
          className={
            'h-24 w-24 rounded-xl' +
            (selected ? ' border-2 border-primary dark:border-primary-dark' : '')
          }
        />
      ) : (
        <View className="h-24 w-24 rounded-xl bg-surface dark:bg-surface-dark" />
      )}
      <Text className="text-xs text-text-muted dark:text-text-muted-dark">
        {takenAt.slice(0, 10)}
      </Text>
    </Pressable>
  );
}
