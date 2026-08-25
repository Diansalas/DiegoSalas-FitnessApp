import type { ImageSourcePropType } from 'react-native';

import { getPublicUrl } from '@/lib/storage';
import { heroImages } from '@/lib/images';
import { useAppSetting, useUpdateAppSetting } from './use-admin-settings';

export type HeroImageKey = keyof typeof heroImages;

// Storage path per slot, or absent -- absent means "use the bundled default
// photo shipped in the app". Paths live in the public `app-images` bucket
// (see migration 20260825220000_app_images_bucket.sql), so a plain public
// URL is enough -- no signed-URL expiry to manage.
export type HeroImageOverrides = Partial<Record<HeroImageKey, string>>;

const HERO_IMAGE_OVERRIDES_FALLBACK: HeroImageOverrides = {};
const SETTING_KEY = 'hero_image_overrides';

export function useHeroImageOverrides() {
  return useAppSetting<HeroImageOverrides>(SETTING_KEY, HERO_IMAGE_OVERRIDES_FALLBACK);
}

export function useUpdateHeroImageOverrides() {
  return useUpdateAppSetting<HeroImageOverrides>(SETTING_KEY);
}

// Resolves the actual image to render for a given slot: the admin-uploaded
// override if one is set, otherwise the bundled default. Screens call this
// instead of reading `heroImages` directly so a Back Office change shows up
// everywhere that slot is used, without touching those screens again.
export function useHeroImageSource(key: HeroImageKey): ImageSourcePropType {
  const overrides = useHeroImageOverrides();
  const overridePath = overrides.data?.value[key];
  if (overridePath) {
    return { uri: getPublicUrl('app-images', overridePath) };
  }
  return heroImages[key];
}
