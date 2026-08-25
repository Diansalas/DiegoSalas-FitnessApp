import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Switch, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { IconBadge } from '@/components/ui/widget';
import { useSession } from '@/context/session-context';
import { usePendingInvitesReceived, useRespondToInvite } from '@/hooks/use-coach-clients';
import { useProfile, useUpdateProfile } from '@/hooks/use-profile';
import { requestNotificationPermission, sendTestNotification } from '@/lib/notifications';
import { supabase } from '@/lib/supabase';
import { widgetAccents } from '@/lib/theme-colors';

// Accepts "6:00", "06:00", "18:5", etc. -- anything with an hour 0-23 and a
// minute 0-59 -- rather than forcing an exact "HH:MM" digit count.
function parseFlexibleTime(text: string): { hour: number; minute: number } | null {
  const match = /^(\d{1,2}):(\d{1,2})$/.exec(text.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

function formatHourMinute(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export default function Settings() {
  const router = useRouter();
  const { session } = useSession();
  const profile = useProfile();
  const updateProfile = useUpdateProfile();
  const invitesReceived = usePendingInvitesReceived();
  const respondToInvite = useRespondToInvite();
  const [respondingId, setRespondingId] = useState<string | null>(null);

  const [workoutReminderTime, setWorkoutReminderTime] = useState('18:00');
  const [timeError, setTimeError] = useState<string | null>(null);
  const [timeSaved, setTimeSaved] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [testSent, setTestSent] = useState(false);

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
    try {
      if (value) {
        const granted = await requestNotificationPermission();
        if (!granted) {
          setPermissionError('Notifications are disabled for this app in your device settings.');
          return;
        }
      }
      await updateProfile.mutateAsync({ [key]: value });
    } catch {
      setPermissionError("Couldn't save. Please try again.");
    }
  }

  async function handleSaveReminderTime() {
    setTimeError(null);
    setTimeSaved(false);
    const parsed = parseFlexibleTime(workoutReminderTime);
    if (!parsed) {
      setTimeError('Enter a time as HH:MM, e.g. 18:00.');
      return;
    }
    const normalized = formatHourMinute(parsed.hour, parsed.minute);
    try {
      await updateProfile.mutateAsync({ workout_reminder_time: `${normalized}:00` });
      setWorkoutReminderTime(normalized);
      setTimeSaved(true);
    } catch {
      setTimeError("Couldn't save. Please try again.");
    }
  }

  async function handleRespondToInvite(linkId: string, accept: boolean) {
    setRespondingId(linkId);
    try {
      await respondToInvite.mutateAsync({ linkId, accept });
    } finally {
      setRespondingId(null);
    }
  }

  async function handleSendTestNotification() {
    setPermissionError(null);
    setTestSent(false);
    const granted = await requestNotificationPermission();
    if (!granted) {
      setPermissionError('Notifications are disabled for this app in your device settings.');
      return;
    }
    await sendTestNotification();
    setTestSent(true);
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
                <View className="flex-row items-center gap-3">
                  <IconBadge icon="construct" color={widgetAccents.purple} />
                  <View className="flex-1">
                    <Text className="text-base font-semibold text-text dark:text-text-dark">
                      Back Office
                    </Text>
                    <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                      Edit meal generation, nutrition formula, and AI coach settings.
                    </Text>
                  </View>
                </View>
              </Card>
            ) : null}

            {profile.data?.role === 'coach' ? (
              <Card onPress={() => router.push('/(tabs)/settings/clients')}>
                <View className="flex-row items-center gap-3">
                  <IconBadge icon="people" color={widgetAccents.blue} />
                  <View className="flex-1">
                    <Text className="text-base font-semibold text-text dark:text-text-dark">
                      My Clients
                    </Text>
                    <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                      Invite clients and assign them workout and meal plans.
                    </Text>
                  </View>
                </View>
              </Card>
            ) : null}

            {invitesReceived.data && invitesReceived.data.length > 0 ? (
              <View className="gap-2">
                <Text className="text-lg font-semibold text-text dark:text-text-dark">
                  Coach invites
                </Text>
                {invitesReceived.data.map((invite) => (
                  <Card key={invite.id}>
                    <Text className="text-base text-text dark:text-text-dark">
                      A coach wants to work with you.
                    </Text>
                    <View className="mt-2 flex-row gap-2">
                      <View className="flex-1">
                        <Button
                          label="Decline"
                          variant="secondary"
                          onPress={() => handleRespondToInvite(invite.id, false)}
                          loading={respondingId === invite.id}
                        />
                      </View>
                      <View className="flex-1">
                        <Button
                          label="Accept"
                          onPress={() => handleRespondToInvite(invite.id, true)}
                          loading={respondingId === invite.id}
                        />
                      </View>
                    </View>
                  </Card>
                ))}
              </View>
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
                    onChangeText={(text) => {
                      setWorkoutReminderTime(text);
                      setTimeSaved(false);
                    }}
                    placeholder="18:00"
                    keyboardType="numbers-and-punctuation"
                  />
                </View>
                <Button
                  label="Save"
                  variant="secondary"
                  onPress={handleSaveReminderTime}
                  loading={updateProfile.isPending}
                />
              </View>
              {timeError ? (
                <Text className="text-sm text-danger dark:text-danger-dark">{timeError}</Text>
              ) : timeSaved ? (
                <Text className="text-sm text-success dark:text-success-dark">Saved.</Text>
              ) : null}
              {permissionError ? (
                <Text className="text-sm text-danger dark:text-danger-dark">{permissionError}</Text>
              ) : null}

              <Button
                label="Send a test notification"
                variant="secondary"
                onPress={handleSendTestNotification}
              />
              {testSent ? (
                <Text className="text-sm text-success dark:text-success-dark">
                  Sent -- it should appear in a few seconds.
                </Text>
              ) : null}
              <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                Workout reminders only fire on your active plan&apos;s scheduled training days --
                use this to check delivery works right now, independent of which day it is.
              </Text>
            </View>
          </>
        )}

        <Button label="Sign out" variant="secondary" onPress={() => supabase.auth.signOut()} />
      </ScrollView>
    </Screen>
  );
}
