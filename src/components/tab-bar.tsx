import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, View, useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { themeColors } from '@/lib/theme-colors';

// Typed against only what's actually used from React Navigation's bottom-tab
// render-prop args -- avoids depending on @react-navigation/bottom-tabs'
// types directly, since it's a transitive dep of expo-router, not a direct
// package.json dependency.
type TabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigation: {
    emit: (event: { type: string; target: string; canPreventDefault: true }) => {
      defaultPrevented: boolean;
    };
    navigate: (name: string) => void;
  };
};

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  today: 'sunny-outline',
  meals: 'restaurant-outline',
  workouts: 'barbell-outline',
  coach: 'chatbubble-ellipses-outline',
  settings: 'settings-outline',
};

export function TabBar({ state, navigation }: TabBarProps) {
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? themeColors.dark : themeColors.light;
  const insets = useSafeAreaInsets();

  // Deliberately NOT position: 'absolute' -- keeping the bar in normal flow
  // means React Navigation reserves its height automatically (same as the
  // stock tab bar), so no screen anywhere needs its own bottom-padding
  // tweaked to avoid content sliding underneath it. The rounded-pill shape
  // plus horizontal margin still reads as "floating" per the design
  // reference, without the overlap tradeoff a truly absolute bar would need.
  return (
    <View
      style={{
        marginHorizontal: 16,
        marginBottom: insets.bottom + 8,
        marginTop: 8,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
        elevation: 8,
      }}
    >
      <View className="overflow-hidden rounded-full border border-glass-border dark:border-glass-border-dark">
        <BlurView
          intensity={50}
          tint={scheme === 'dark' ? 'dark' : 'light'}
          className="flex-row justify-around bg-glass-tint px-2 py-3 dark:bg-glass-tint-dark"
        >
          {state.routes.map((route, index) => {
            const isFocused = state.index === index;
            const iconName = ICONS[route.name] ?? 'ellipse-outline';

            function onPress() {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                className="items-center justify-center px-3 py-1"
              >
                {isFocused ? (
                  <LinearGradient
                    colors={[colors.primary, colors.accentTo]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ position: 'absolute', width: 40, height: 40, borderRadius: 20 }}
                  />
                ) : null}
                <Ionicons
                  name={iconName}
                  size={22}
                  color={isFocused ? '#ffffff' : colors.textMuted}
                />
              </Pressable>
            );
          })}
        </BlurView>
      </View>
    </View>
  );
}
