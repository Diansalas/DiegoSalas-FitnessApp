import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useCreateFridgeScan, useUpdateFridgeScan } from '@/hooks/use-fridge-scan';
import { useMediaPicker, type PickedMedia } from '@/hooks/use-media-picker';
import { invokeEdgeFunction } from '@/lib/edge-functions';
import { uploadToBucket } from '@/lib/storage';

type ExtractIngredientsResponse = {
  ok: true;
  items: { name: string; confidence: 'high' | 'medium' | 'low'; estimated_quantity: string }[];
  notes: string;
};

export default function FridgeScan() {
  const router = useRouter();
  const { pickFromLibrary, captureFromCamera } = useMediaPicker();
  const createFridgeScan = useCreateFridgeScan();
  const updateFridgeScan = useUpdateFridgeScan();

  const [photos, setPhotos] = useState<PickedMedia[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAddFromCamera() {
    const photo = await captureFromCamera({ base64: true });
    if (photo) setPhotos((current) => [...current, photo]);
  }

  async function handleAddFromLibrary() {
    const photo = await pickFromLibrary({ mediaType: 'images', base64: true });
    if (photo) setPhotos((current) => [...current, photo]);
  }

  function removePhoto(index: number) {
    setPhotos((current) => current.filter((_, i) => i !== index));
  }

  async function handleExtract() {
    if (photos.length === 0) {
      setError('Add at least one photo first.');
      return;
    }
    setError(null);
    setExtracting(true);

    try {
      const scan = await createFridgeScan.mutateAsync({
        photo_paths: [],
        photo_retained: false,
        extracted_ingredients: [],
      });

      const photoPaths = await Promise.all(
        photos.map((photo, index) =>
          uploadToBucket(
            'fridge-scans',
            `${scan.user_id}/${scan.id}/${index}.jpg`,
            photo.uri,
            photo.mimeType,
          ),
        ),
      );
      await updateFridgeScan.mutateAsync({ id: scan.id, updates: { photo_paths: photoPaths } });

      const data = await invokeEdgeFunction<ExtractIngredientsResponse>('extract-ingredients', {
        images: photos.map((photo) => ({ base64: photo.base64, mimeType: photo.mimeType })),
      });

      await updateFridgeScan.mutateAsync({
        id: scan.id,
        updates: { extracted_ingredients: { items: data.items, notes: data.notes } },
      });

      router.replace({
        pathname: '/(tabs)/meals/generate/fridge-review',
        params: { scanId: scan.id },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't read your photos. Please try again.");
    } finally {
      setExtracting(false);
    }
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Scan your fridge</Text>
        <Text className="text-base text-text-muted dark:text-text-muted-dark">
          Add one or more photos of your fridge, pantry, or freezer.
        </Text>

        {photos.length > 0 ? (
          <View className="flex-row flex-wrap gap-3">
            {photos.map((photo, index) => (
              <View key={photo.uri + index} className="gap-1">
                <Image source={{ uri: photo.uri }} className="h-24 w-24 rounded-xl" />
                <Button label="Remove" variant="destructive" onPress={() => removePhoto(index)} />
              </View>
            ))}
          </View>
        ) : null}

        <View className="gap-3">
          <Button label="Take a photo" onPress={handleAddFromCamera} variant="secondary" />
          <Button label="Choose from library" onPress={handleAddFromLibrary} variant="secondary" />
        </View>

        {error ? <ErrorState message={error} onRetry={handleExtract} /> : null}

        <Button
          label="Extract ingredients"
          onPress={handleExtract}
          loading={extracting}
          disabled={photos.length === 0}
        />
      </ScrollView>
    </Screen>
  );
}
