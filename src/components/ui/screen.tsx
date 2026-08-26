import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MAX_CONTENT_WIDTH } from '@/lib/layout';
import { themeColors } from '@/lib/theme-colors';

export function Screen({ children }: { children: ReactNode }) {
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? themeColors.dark : themeColors.light;
  const { width } = useWindowDimensions();
  const isWide = width > MAX_CONTENT_WIDTH;

  return (
    <View className="flex-1">
      <LinearGradient
        colors={[colors.background, colors.backgroundGradientEnd]}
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
