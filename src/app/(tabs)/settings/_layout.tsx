import { Stack } from 'expo-router';

export default function SettingsLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Settings' }} />
      <Stack.Screen name="admin/index" options={{ title: 'Back Office' }} />
      <Stack.Screen name="admin/meal-defaults" options={{ title: 'Meal Generation' }} />
      <Stack.Screen name="admin/nutrition-formula" options={{ title: 'Nutrition Formula' }} />
      <Stack.Screen name="admin/ai-coach-defaults" options={{ title: 'AI Coach' }} />
      <Stack.Screen name="admin/users" options={{ title: 'User Management' }} />
      <Stack.Screen name="clients/index" options={{ title: 'My Clients' }} />
      <Stack.Screen name="clients/[clientId]/index" options={{ title: 'Client' }} />
    </Stack>
  );
}
