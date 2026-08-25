import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Switch, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useSession } from '@/context/session-context';
import { useProfile, useUpdateProfile } from '@/hooks/use-profile';
import { requestNotificationPermission } from '@/lib/notifications';
import { supabase } from '@/lib/supabase';

export default function Settings() {
  const router = useRouter();
  const { session } = useSession();
  const profile = useProfile();
  const updateProfile = useUpdateProfile();

  const [workoutReminderTime, setWorkoutReminderTime] = useState('18:00');
  const [timeError, setTimeError] = useState<string | null>(null);
  const [permissionError, setPermissionError] = useState<string | null>(null);

  useEffect(() => {
    if (profile.data?.workout_reminder_time) {
      setWorkoutReminderTime(profile.data.workout_reminder_time.slice(0, 5));
    }
  }, [profile.data?.workout_reminder_time]);

  async function handleToggleReminder(
    key: 'meal_reminders_enabled' | 'workout_reminders_enabled',
    value: boolean,
  ) {
    setPermissionError(null);
    if (value) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        setPermissionError('Notifications are disabled for this app in your device settings.');
        return;
      }
    }
    await updateProfile.mutateAsync({ [key]: value });
  }

  async function handleSaveReminderTime() {
    setTimeError(null);
    if (!/^\d{2}:\d{2}$/.test(workoutReminderTime)) {
      setTimeError('Enter a time as HH:MM, e.g. 18:00.');
      return;
    }
    await updateProfile.mutateAsync({ workout_reminder_time: `${workoutReminderTime}:00` });
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <View className="gap-1">
          <Text className="text-2xl font-bold text-text dark:text-text-dark">Settings</Text>
          <Text className="text-base text-text-muted dark:text-text-muted-dark">
            Signed in as {session?.user.email}
          </Text>
        </View>

        {profile.isLoading ? (
          <ActivityIndicator />
        ) : profile.error ? (
          <ErrorState message="Couldn't load your profile." onRetry={() => profile.refetch()} />
        ) : (
          <>
            {profile.data?.role === 'admin' ? (
              <Card onPress={() => router.push('/(tabs)/settings/admin')}>
                <Text className="text-base font-semibold text-text dark:text-text-dark">
                  Back Office
                </Text>
                <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                  Edit meal generation, nutrition formula, and AI coach settings.
                </Text>
              </Card>
            ) : null}

            <View className="gap-3">
              <Text className="text-lg font-semibold text-text dark:text-text-dark">Reminders</Text>

              <View className="flex-row items-center justify-between">
                <Text className="text-sm font-medium text-text dark:text-text-dark">
                  Meal reminders
                </Text>
                <Switch
                  value={profile.data?.meal_reminders_enabled ?? true}
                  onValueChange={(value) => handleToggleReminder('meal_reminders_enabled', value)}
                />
              </View>
              <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                A reminder at each of your meal times, from Meals &gt; Meal Times.
              </Text>

              <View className="flex-row items-center justify-between">
                <Text className="text-sm font-medium text-text dark:text-text-dark">
                  Workout reminders
                </Text>
                <Switch
                  value={profile.data?.workout_reminders_enabled ?? true}
                  onValueChange={(value) =>
                    handleToggleReminder('workout_reminders_enabled', value)
                  }
                />
              </View>
              <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                A reminder on each scheduled training day in your active plan.
              </Text>

              <View className="flex-row items-end gap-2">
                <View className="flex-1">
                  <TextField
                    label="Workout reminder time (HH:MM)"
                    value={workoutReminderTime}
                    onChangeText={setWorkoutReminderTime}
                    placeholder="18:00"
                  />
                </View>
                <Button label="Save" variant="secondary" onPress={handleSaveReminderTime} />
              </View>
              {timeError ? (
                <Text className="text-sm text-danger dark:text-danger-dark">{timeError}</Text>
              ) : null}
              {permissionError ? (
                <Text className="text-sm text-danger dark:text-danger-dark">{permissionError}</Text>
              ) : null}
            </View>
          </>
        )}

        <Button label="Sign out" variant="secondary" onPress={() => supabase.auth.signOut()} />
      </ScrollView>
    </Screen>
  );
}
