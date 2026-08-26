import { Stack } from 'expo-router';

export default function WorkoutsLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Workouts', headerShown: false }} />
      <Stack.Screen name="plan/index" options={{ title: 'My Plan' }} />
      <Stack.Screen name="plan/new" options={{ title: 'New Plan' }} />
      <Stack.Screen name="plan/day/[dayId]/index" options={{ title: 'Edit Day' }} />
      <Stack.Screen name="plan/day/[dayId]/add-exercise" options={{ title: 'Add Exercise' }} />
      <Stack.Screen name="library/index" options={{ title: 'Exercise Library' }} />
      <Stack.Screen name="library/[exerciseId]" options={{ title: 'Exercise' }} />
      <Stack.Screen name="history/index" options={{ title: 'Progress' }} />
      <Stack.Screen name="history/log-measurement" options={{ title: 'Log Measurement' }} />
      <Stack.Screen name="history/date-range" options={{ title: 'Select Dates' }} />
      <Stack.Screen name="history/photos/index" options={{ title: 'Progress Photos' }} />
      <Stack.Screen name="history/photos/compare" options={{ title: 'Compare Photos' }} />
      <Stack.Screen
        name="session/[sessionId]/index"
        options={{
          title: 'Workout',
          headerShown: false,
          presentation: 'fullScreenModal',
          gestureEnabled: false,
        }}
      />
      <Stack.Screen name="session/[sessionId]/add-exercise" options={{ title: 'Add Exercise' }} />
    </Stack>
  );
}
