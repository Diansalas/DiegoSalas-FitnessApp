import type { ImageSourcePropType } from 'react-native';

import { heroImages, widgetImages } from '@/lib/images';
import { getPublicUrl } from '@/lib/storage';
import { useAppSetting, useUpdateAppSetting } from './use-admin-settings';

const defaultImages = { ...heroImages, ...widgetImages };

export type ImageSlotKey = keyof typeof defaultImages;

// Storage path per slot, or absent -- absent means "use the bundled default
// photo shipped in the app". Paths live in the public `app-images` bucket
// (see migration 20260825220000_app_images_bucket.sql), so a plain public
// URL is enough -- no signed-URL expiry to manage.
export type ImageOverrides = Partial<Record<ImageSlotKey, string>>;

const IMAGE_OVERRIDES_FALLBACK: ImageOverrides = {};
const SETTING_KEY = 'hero_image_overrides';

export function useImageOverrides() {
  return useAppSetting<ImageOverrides>(SETTING_KEY, IMAGE_OVERRIDES_FALLBACK);
}

export function useUpdateImageOverrides() {
  return useUpdateAppSetting<ImageOverrides>(SETTING_KEY);
}

// Resolves the actual image to render for a given slot: the admin-uploaded
// override if one is set, otherwise the bundled default. Screens call this
// instead of reading `heroImages`/`widgetImages` directly so a Back Office
// change shows up everywhere that slot is used, without touching those
// screens again.
export function useImageSource(key: ImageSlotKey): ImageSourcePropType {
  const overrides = useImageOverrides();
  const overridePath = overrides.data?.value[key];
  if (overridePath) {
    return { uri: getPublicUrl('app-images', overridePath) };
  }
  return defaultImages[key];
}
