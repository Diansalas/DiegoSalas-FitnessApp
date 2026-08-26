import { Stack } from 'expo-router';

export default function CoachLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Coach', headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ title: 'Set Up Your Coach' }} />
      <Stack.Screen name="generate" options={{ title: 'Your Routine' }} />
      <Stack.Screen name="checkin" options={{ title: 'Check In' }} />
    </Stack>
  );
}
