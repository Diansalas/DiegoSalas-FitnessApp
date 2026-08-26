import { Redirect, Tabs } from 'expo-router';
import { View } from 'react-native';

import { TabBar } from '@/components/tab-bar';
import { useSession } from '@/context/session-context';

export default function TabsLayout() {
  const { session } = useSession();

  if (!session) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  // The tab bar's own margin (space around it, for the floating-pill look)
  // isn't painted by the bar itself -- without a background here, that gap
  // falls through to the page's default white on web. Each Screen paints its
  // own gradient, but that stops at the screen's edge, not the navigator's.
  return (
    <View className="flex-1 bg-background dark:bg-background-dark">
      <Tabs tabBar={(props: any) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="today" options={{ title: 'Today' }} />
        <Tabs.Screen name="meals" options={{ title: 'Meals' }} />
        <Tabs.Screen name="workouts" options={{ title: 'Workouts' }} />
        <Tabs.Screen name="coach" options={{ title: 'Coach' }} />
        <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
      </Tabs>
    </View>
  );
}
