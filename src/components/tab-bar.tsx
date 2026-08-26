import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_CONTENT_WIDTH } from '@/lib/layout';
import { widgetAccents } from '@/lib/theme-colors';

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

// Outline glyph when inactive, filled glyph + a distinct accent color when
// active -- a colorful per-tab identity (matching the Widget accent system)
// reads far more "alive" than one uniform tint for every tab.
const TAB_CONFIG: Record<
  string,
  { outline: keyof typeof Ionicons.glyphMap; filled: keyof typeof Ionicons.glyphMap; color: string }
> = {
  today: { outline: 'sunny-outline', filled: 'sunny', color: widgetAccents.blue },
  meals: { outline: 'restaurant-outline', filled: 'restaurant', color: widgetAccents.orange },
  workouts: { outline: 'barbell-outline', filled: 'barbell', color: widgetAccents.green },
  coach: {
    outline: 'chatbubble-ellipses-outline',
    filled: 'chatbubble-ellipses',
    color: widgetAccents.purple,
  },
  settings: { outline: 'settings-outline', filled: 'settings', color: widgetAccents.pink },
};

export function TabBar({ state, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width > MAX_CONTENT_WIDTH;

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
        shadowOpacity: 0.35,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 10 },
        elevation: 10,
        ...(isWide ? { maxWidth: MAX_CONTENT_WIDTH - 32, alignSelf: 'center' as const } : null),
      }}
    >
      <View
        className="overflow-hidden rounded-full"
        style={{ borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' }}
      >
        <BlurView
          intensity={70}
          tint="dark"
          style={{ backgroundColor: 'rgba(18,16,32,0.82)' }}
          className="flex-row justify-around px-2 py-3"
        >
          {state.routes.map((route, index) => {
            const isFocused = state.index === index;
            const config = TAB_CONFIG[route.name] ?? {
              outline: 'ellipse-outline' as const,
              filled: 'ellipse' as const,
              color: widgetAccents.blue,
            };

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
                  // Shadow lives on this outer view, not on the clipped
                  // gradient -- `overflow: hidden` (needed to round the
                  // gradient's corners) would otherwise clip the shadow too.
                  <View
                    style={{
                      position: 'absolute',
                      width: 46,
                      height: 46,
                      borderRadius: 23,
                      backgroundColor: config.color,
                      shadowColor: config.color,
                      shadowOpacity: 0.85,
                      shadowRadius: 10,
                      shadowOffset: { width: 0, height: 0 },
                      elevation: 6,
                    }}
                  >
                    <View style={{ width: 46, height: 46, borderRadius: 23, overflow: 'hidden' }}>
                      <LinearGradient
                        colors={[config.color, 'rgba(255,255,255,0.25)']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={{ width: 46, height: 46 }}
                      />
                    </View>
                  </View>
                ) : null}
                <Ionicons
                  name={isFocused ? config.filled : config.outline}
                  size={24}
                  color={isFocused ? '#ffffff' : '#c7c7d1'}
                />
              </Pressable>
            );
          })}
        </BlurView>
      </View>
    </View>
  );
}
