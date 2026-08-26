import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import type { ImageSourcePropType } from 'react-native';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MAX_CONTENT_WIDTH } from '@/lib/layout';

// A required local image carries its own intrinsic width/height, and on web
// that wins over `position: absolute` + inset-only sizing (StyleSheet.
// absoluteFill has no explicit width/height, relying on the insets to imply
// "fill the parent" -- which a local image's baked-in size overrides). An
// explicit 100%/100% forces the fill regardless.
const FULL_BLEED_IMAGE_STYLE = [
  StyleSheet.absoluteFill,
  { width: '100%' as const, height: '100%' as const },
];

// Full-bleed photo background behind an entire screen (auth sign-in/sign-up)
// -- a dark scrim gradient sits over the photo so foreground text/cards stay
// legible regardless of the photo's own brightness, matching the "photo +
// frosted card" pattern from the design reference.
export function HeroBackground({
  source,
  children,
}: {
  source: ImageSourcePropType;
  children: ReactNode;
}) {
  const { width } = useWindowDimensions();
  const isWide = width > MAX_CONTENT_WIDTH;

  return (
    <View className="flex-1 bg-black">
      <Image source={source} style={FULL_BLEED_IMAGE_STYLE} resizeMode="cover" />
      <LinearGradient
        colors={['rgba(0,0,0,0.35)', 'rgba(0,0,0,0.55)', 'rgba(0,0,0,0.92)']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView className="flex-1">
        <View
          className="flex-1 gap-4 px-4 py-4"
          style={
            isWide ? { maxWidth: MAX_CONTENT_WIDTH, width: '100%', alignSelf: 'center' } : undefined
          }
        >
          {children}
        </View>
      </SafeAreaView>
    </View>
  );
}

// Rounded inline banner used near the top of a tab screen's ScrollView --
// a fixed-height photo card with a bottom-anchored gradient scrim and
// overlaid title/subtitle, giving each section (Today/Meals/Workouts/Coach)
// its own visual identity instead of a flat text header.
export function HeroBanner({
  source,
  title,
  subtitle,
  height = 160,
}: {
  source: ImageSourcePropType;
  title: string;
  subtitle?: string;
  height?: number;
}) {
  return (
    <View className="overflow-hidden rounded-3xl" style={{ height }}>
      <Image source={source} style={FULL_BLEED_IMAGE_STYLE} resizeMode="cover" />
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.75)']}
        locations={[0.35, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View className="flex-1 justify-end p-4">
        <Text className="text-xl font-extrabold text-white">{title}</Text>
        {subtitle ? <Text className="mt-0.5 text-sm text-white/80">{subtitle}</Text> : null}
      </View>
    </View>
  );
}
