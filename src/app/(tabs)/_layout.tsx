import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { useColorScheme } from 'react-native';

import { useSession } from '@/context/session-context';

const ICONS = {
  today: 'sunny-outline',
  meals: 'restaurant-outline',
  workouts: 'barbell-outline',
  coach: 'chatbubble-ellipses-outline',
  settings: 'settings-outline',
} as const;

export default function TabsLayout() {
  const { session } = useSession();
  const colorScheme = useColorScheme();

  if (!session) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  const activeColor = colorScheme === 'dark' ? '#3b82f6' : '#2563eb';
  const inactiveColor = colorScheme === 'dark' ? '#a1a1aa' : '#71717a';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: inactiveColor,
      }}
    >
      <Tabs.Screen
        name="today"
        options={{
          title: 'Today',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={ICONS.today} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="meals"
        options={{
          title: 'Meals',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={ICONS.meals} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="workouts"
        options={{
          title: 'Workouts',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={ICONS.workouts} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="coach"
        options={{
          title: 'Coach',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={ICONS.coach} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={ICONS.settings} color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
