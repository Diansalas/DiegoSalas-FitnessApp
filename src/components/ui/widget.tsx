import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import type { ImageSourcePropType } from 'react-native';
import { Image, Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';

import { themeColors } from '@/lib/theme-colors';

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
  value: string;
  unit?: string;
  trend?: string;
  backgroundImage?: ImageSourcePropType;
  children?: ReactNode;
  onPress?: () => void;
};

// A colorful, at-a-glance stat card -- icon badge + bold number + label,
// optionally over a photo backdrop, optionally wrapping a small chart
// (`children`, e.g. a sparkline) below the headline number. Used in place
// of a plain chart card wherever a metric deserves a "widget" treatment.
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
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? themeColors.dark : themeColors.light;
  const Wrapper = onPress ? Pressable : View;

  if (backgroundImage) {
    return (
      <Wrapper onPress={onPress} className="overflow-hidden rounded-3xl">
        <Image source={backgroundImage} style={StyleSheet.absoluteFill} resizeMode="cover" />
        <LinearGradient
          colors={['rgba(0,0,0,0.15)', 'rgba(0,0,0,0.8)']}
          style={StyleSheet.absoluteFill}
        />
        <View className="gap-3 p-4">
          <IconBadge icon={icon} color="#ffffff" />
          <View>
            <Text className="text-3xl font-extrabold text-white">
              {value}
              {unit ? <Text className="text-base font-semibold text-white/80"> {unit}</Text> : null}
            </Text>
            <Text className="text-sm text-white/80">{label}</Text>
            {trend ? <Text className="mt-1 text-xs text-white/70">{trend}</Text> : null}
          </View>
          {children}
        </View>
      </Wrapper>
    );
  }

  return (
    <Wrapper
      onPress={onPress}
      className="gap-3 rounded-3xl border p-4"
      style={{
        backgroundColor: hexToRgba(accentColor, scheme === 'dark' ? 0.14 : 0.08),
        borderColor: hexToRgba(accentColor, 0.25),
      }}
    >
      <IconBadge icon={icon} color={accentColor} />
      <View>
        <Text className="text-3xl font-extrabold" style={{ color: colors.text }}>
          {value}
          {unit ? (
            <Text className="text-base font-semibold" style={{ color: colors.textMuted }}>
              {' '}
              {unit}
            </Text>
          ) : null}
        </Text>
        <Text className="text-sm" style={{ color: colors.textMuted }}>
          {label}
        </Text>
        {trend ? (
          <Text className="mt-1 text-xs" style={{ color: accentColor }}>
            {trend}
          </Text>
        ) : null}
      </View>
      {children}
    </Wrapper>
  );
}
