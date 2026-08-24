import * as ImagePicker from 'expo-image-picker';

export type PickedMedia = {
  uri: string;
  base64: string | null;
  mimeType: string;
};

function toPickedMedia(
  asset: ImagePicker.ImagePickerAsset,
  fallbackMimeType: string,
): PickedMedia {
  return {
    uri: asset.uri,
    base64: asset.base64 ?? null,
    mimeType: asset.mimeType ?? fallbackMimeType,
  };
}

export function useMediaPicker() {
  async function pickFromLibrary(options?: {
    mediaType?: 'images' | 'videos';
    base64?: boolean;
  }): Promise<PickedMedia | null> {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return null;

    const mediaType = options?.mediaType ?? 'images';
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: [mediaType],
      base64: options?.base64 ?? false,
      quality: 0.7,
    });
    if (result.canceled || result.assets.length === 0) return null;

    return toPickedMedia(result.assets[0], mediaType === 'videos' ? 'video/mp4' : 'image/jpeg');
  }

  async function captureFromCamera(options?: { base64?: boolean }): Promise<PickedMedia | null> {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return null;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      base64: options?.base64 ?? false,
      quality: 0.7,
    });
    if (result.canceled || result.assets.length === 0) return null;

    return toPickedMedia(result.assets[0], 'image/jpeg');
  }

  return { pickFromLibrary, captureFromCamera };
}
