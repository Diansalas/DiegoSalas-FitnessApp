// Local (on-device) scheduled notifications for meal/workout reminders --
// no server or push token involved. Confirmed via Expo SDK 54 docs that
// local scheduled notifications work in Expo Go on both platforms (only
// remote/push notifications need a dev build), so this needs no EAS build
// to test.

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL_ID = 'reminders';
const MEAL_REMINDER_PREFIX = 'meal-reminder:';
const WORKOUT_REMINDER_PREFIX = 'workout-reminder:';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// Fires a few seconds from now, independent of any DAILY/WEEKLY schedule --
// lets the user confirm the whole permission -> channel -> delivery
// pipeline actually works on their device right now, rather than waiting
// for a real meal time or the right day of the week to find out.
export async function sendTestNotification(): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Test notification',
      body: 'If you see this, reminders work on your device.',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 3,
      channelId: CHANNEL_ID,
    },
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    // Android 13+ requires the channel to exist before requesting permission.
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

// Expo's WEEKLY trigger numbers weekdays 1=Sunday..7=Saturday (confirmed
// directly in expo-notifications' own type declarations, not just the
// public docs, which don't state this). Our day_of_week convention
// (src/lib/date.ts's getISODayOfWeek) is ISO: 1=Monday..7=Sunday.
function toExpoWeekday(isoDayOfWeek: number): number {
  return (isoDayOfWeek % 7) + 1;
}

function parseHourMinute(time: string): { hour: number; minute: number } {
  const [hour, minute] = time.split(':').map(Number);
  return { hour, minute };
}

export type SyncNotificationsInput = {
  mealSlots: { id: string; label: string; slot_time: string }[];
  activePlanDayNumbers: number[];
  mealRemindersEnabled: boolean;
  workoutRemindersEnabled: boolean;
  workoutReminderTime: string;
};

// Cancels every previously-scheduled reminder and reschedules fresh ones
// from current data. Cheap enough to call on every app launch and whenever
// the underlying data (meal slots, active plan, reminder prefs) changes --
// simpler and more robust than trying to diff old vs. new schedules.
export async function syncScheduledNotifications(input: SyncNotificationsInput): Promise<void> {
  const existing = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    existing
      .filter(
        (notification) =>
          notification.identifier.startsWith(MEAL_REMINDER_PREFIX) ||
          notification.identifier.startsWith(WORKOUT_REMINDER_PREFIX),
      )
      .map((notification) =>
        Notifications.cancelScheduledNotificationAsync(notification.identifier),
      ),
  );

  // Each category is scheduled independently -- a bad value in one (e.g. a
  // malformed time) shouldn't silently prevent the other from being
  // (re)scheduled.
  if (input.mealRemindersEnabled) {
    try {
      for (const slot of input.mealSlots) {
        const { hour, minute } = parseHourMinute(slot.slot_time);
        await Notifications.scheduleNotificationAsync({
          identifier: `${MEAL_REMINDER_PREFIX}${slot.id}`,
          content: { title: slot.label, body: `Time for ${slot.label.toLowerCase()}.` },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour,
            minute,
            channelId: CHANNEL_ID,
          },
        });
      }
    } catch (error) {
      console.warn('[notifications] failed to schedule meal reminders', error);
    }
  }

  if (input.workoutRemindersEnabled) {
    try {
      const { hour, minute } = parseHourMinute(input.workoutReminderTime);
      for (const isoDay of input.activePlanDayNumbers) {
        await Notifications.scheduleNotificationAsync({
          identifier: `${WORKOUT_REMINDER_PREFIX}${isoDay}`,
          content: { title: 'Workout day', body: "It's a scheduled training day -- let's go." },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            weekday: toExpoWeekday(isoDay),
            hour,
            minute,
            channelId: CHANNEL_ID,
          },
        });
      }
    } catch (error) {
      console.warn('[notifications] failed to schedule workout reminders', error);
    }
  }
}
