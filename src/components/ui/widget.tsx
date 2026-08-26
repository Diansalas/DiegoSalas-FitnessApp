import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import type { ImageSourcePropType } from 'react-native';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { themeColors } from '@/lib/theme-colors';

// See hero-image.tsx for why this needs an explicit width/height alongside
// absoluteFill -- a required local image's intrinsic size otherwise wins on
// web, capping the "background" at the source photo's own pixel dimensions.
const FULL_BLEED_IMAGE_STYLE = [
  StyleSheet.absoluteFill,
  { width: '100%' as const, height: '100%' as const },
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// A small colored circular icon badge -- reused standalone on card headers
// (Today, Settings rows) and inside Widget itself.
export function IconBadge({
  icon,
  color,
  size = 40,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: hexToRgba(color, 0.18),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={icon} size={size * 0.5} color={color} />
    </View>
  );
}

type WidgetProps = {
  icon: keyof typeof Ionicons.glyphMap;
  accentColor: string;
  label: string;
  // Omit (or pass '') for a nav-only widget with no stat to headline --
  // the label renders large instead, matching a plain "go here" tile.
  value?: string;
  unit?: string;
  trend?: string;
  backgroundImage?: ImageSourcePropType;
  children?: ReactNode;
  onPress?: () => void;
};

// A colorful, at-a-glance stat card -- a colored top accent stripe, icon
// badge, oversized number, and label, optionally over a photo backdrop,
// optionally wrapping a small chart (`children`, e.g. a sparkline) below the
// headline number. Used in place of a plain chart card wherever a metric
// deserves a "widget" treatment. Every variant carries a soft glow shadow in
// its accent color so the grid reads as distinct, colorful tiles rather than
// uniform gray boxes.
export function Widget({
  icon,
  accentColor,
  label,
  value,
  unit,
  trend,
  backgroundImage,
  children,
  onPress,
}: WidgetProps) {
  const glowStyle = {
    shadowColor: accentColor,
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  };
  const Wrapper = onPress ? Pressable : View;
  const hasValue = !!value;

  if (backgroundImage) {
    return (
      <Wrapper onPress={onPress} style={glowStyle}>
        <View className="overflow-hidden rounded-3xl">
          <Image source={backgroundImage} style={FULL_BLEED_IMAGE_STYLE} resizeMode="cover" />
          <LinearGradient
            colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.85)']}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={{ backgroundColor: accentColor }}
            className="absolute left-0 right-0 top-0 h-1"
          />
          <View className="gap-3 p-4">
            <IconBadge icon={icon} color="#ffffff" />
            <View>
              {hasValue ? (
                <>
                  <Text className="text-4xl font-extrabold text-white">
                    {value}
                    {unit ? (
                      <Text className="text-base font-semibold text-white/80"> {unit}</Text>
                    ) : null}
                  </Text>
                  <Text className="text-sm text-white/80">{label}</Text>
                </>
              ) : (
                <Text className="text-lg font-extrabold text-white">{label}</Text>
              )}
              {trend ? <Text className="mt-1 text-xs text-white/70">{trend}</Text> : null}
            </View>
            {children}
          </View>
        </View>
      </Wrapper>
    );
  }

  return (
    <Wrapper onPress={onPress} style={glowStyle}>
      <View
        className="gap-3 overflow-hidden rounded-3xl border p-4"
        style={{
          backgroundColor: hexToRgba(accentColor, 0.14),
          borderColor: hexToRgba(accentColor, 0.3),
        }}
      >
        <View
          style={{ backgroundColor: accentColor }}
          className="absolute left-0 right-0 top-0 h-1"
        />
        <IconBadge icon={icon} color={accentColor} />
        <View>
          {hasValue ? (
            <>
              <Text className="text-4xl font-extrabold" style={{ color: themeColors.dark.text }}>
                {value}
                {unit ? (
                  <Text
                    className="text-base font-semibold"
                    style={{ color: themeColors.dark.textMuted }}
                  >
                    {' '}
                    {unit}
                  </Text>
                ) : null}
              </Text>
              <Text className="text-sm" style={{ color: themeColors.dark.textMuted }}>
                {label}
              </Text>
            </>
          ) : (
            <Text className="text-lg font-extrabold" style={{ color: themeColors.dark.text }}>
              {label}
            </Text>
          )}
          {trend ? (
            <Text className="mt-1 text-xs" style={{ color: accentColor }}>
              {trend}
            </Text>
          ) : null}
        </View>
        {children}
      </View>
    </Wrapper>
  );
}
