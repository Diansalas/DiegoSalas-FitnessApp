import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, View, type ViewStyle } from 'react-native';

// expo-blur's BlurView ignores tint/backgroundColor on web -- it renders a
// plain light box regardless of what's passed, which reads as broken against
// this app's dark theme. Web gets a flat tinted View instead (no real blur,
// but the correct color) rather than that default fallback.
export function GlassSurface({
  children,
  intensity,
  backgroundColor,
  className,
  style,
}: {
  children: ReactNode;
  intensity: number;
  backgroundColor: string;
  className?: string;
  style?: ViewStyle;
}) {
  if (Platform.OS === 'web') {
    return (
      <View className={className} style={[{ backgroundColor }, style]}>
        {children}
      </View>
    );
  }

  return (
    <BlurView intensity={intensity} tint="dark" className={className} style={style}>
      {children}
    </BlurView>
  );
}
