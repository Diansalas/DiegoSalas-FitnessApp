import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { themeColors } from '@/lib/theme-colors';

export function Screen({ children }: { children: ReactNode }) {
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? themeColors.dark : themeColors.light;

  return (
    <View className="flex-1">
      <LinearGradient
        colors={[colors.background, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView className="flex-1">
        <View className="flex-1 gap-4 px-4 py-4">{children}</View>
      </SafeAreaView>
    </View>
  );
}
