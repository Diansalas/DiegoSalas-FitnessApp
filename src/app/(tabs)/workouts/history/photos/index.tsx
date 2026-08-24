import { useRouter } from 'expo-router';
import { ActivityIndicator, Image, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useMediaPicker } from '@/hooks/use-media-picker';
import { useAddProgressPhoto, useProgressPhotos } from '@/hooks/use-progress-photos';
import { useSignedUrl } from '@/hooks/use-signed-url';

function PhotoThumbnail({ path, takenAt }: { path: string; takenAt: string }) {
  const signedUrl = useSignedUrl('progress-photos', path);
  if (!signedUrl.data) {
    return <View className="h-32 w-32 rounded-xl bg-surface dark:bg-surface-dark" />;
  }
  return (
    <View className="gap-1">
      <Image source={{ uri: signedUrl.data }} className="h-32 w-32 rounded-xl" />
      <Text className="text-xs text-text-muted dark:text-text-muted-dark">
        {takenAt.slice(0, 10)}
      </Text>
    </View>
  );
}

export default function ProgressPhotos() {
  const router = useRouter();
  const photos = useProgressPhotos();
  const addPhoto = useAddProgressPhoto();
  const { pickFromLibrary, captureFromCamera } = useMediaPicker();

  async function handleAdd(source: 'camera' | 'library') {
    const photo =
      source === 'camera'
        ? await captureFromCamera()
        : await pickFromLibrary({ mediaType: 'images' });
    if (!photo) return;
    await addPhoto.mutateAsync({ localUri: photo.uri, mimeType: photo.mimeType });
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Progress Photos</Text>

        <View className="flex-row gap-3">
          <View className="flex-1">
            <Button
              label="Take photo"
              variant="secondary"
              onPress={() => handleAdd('camera')}
              loading={addPhoto.isPending}
            />
          </View>
          <View className="flex-1">
            <Button
              label="Choose from library"
              variant="secondary"
              onPress={() => handleAdd('library')}
              loading={addPhoto.isPending}
            />
          </View>
        </View>

        {photos.isLoading ? (
          <ActivityIndicator />
        ) : photos.error ? (
          <ErrorState message="Couldn't load your photos." onRetry={() => photos.refetch()} />
        ) : photos.data && photos.data.length > 0 ? (
          <>
            <View className="flex-row flex-wrap gap-3">
              {photos.data.map((photo) => (
                <PhotoThumbnail key={photo.id} path={photo.photo_path} takenAt={photo.taken_at} />
              ))}
            </View>
            <Button
              label="Compare two photos"
              onPress={() => router.push('/(tabs)/workouts/history/photos/compare')}
            />
          </>
        ) : (
          <EmptyState
            title="No progress photos yet"
            message="Add your first photo to start tracking visual progress over time."
          />
        )}
      </ScrollView>
    </Screen>
  );
}
