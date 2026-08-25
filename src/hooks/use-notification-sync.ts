import { useEffect } from 'react';

import { useMealSlots } from '@/hooks/use-meal-slots';
import { useProfile } from '@/hooks/use-profile';
import { useActiveWorkoutPlan } from '@/hooks/use-workout-plan';
import { syncScheduledNotifications } from '@/lib/notifications';

// Re-syncs local reminders whenever the underlying data changes (meal
// slots, active plan, reminder prefs) or on app launch. Cancel-and-
// reschedule-everything is simpler and more robust than diffing old vs.
// new schedules -- see syncScheduledNotifications.
export function useNotificationSync() {
  const profile = useProfile();
  const mealSlots = useMealSlots();
  const activePlan = useActiveWorkoutPlan();

  useEffect(() => {
    if (!profile.data || !mealSlots.data) return;

    const activePlanDayNumbers = Array.from(
      new Set((activePlan.data?.workout_plan_days ?? []).map((day) => day.day_of_week)),
    );

    syncScheduledNotifications({
      mealSlots: mealSlots.data.map((slot) => ({
        id: slot.id,
        label: slot.label,
        slot_time: slot.slot_time,
      })),
      activePlanDayNumbers,
      mealRemindersEnabled: profile.data.meal_reminders_enabled,
      workoutRemindersEnabled: profile.data.workout_reminders_enabled,
      workoutReminderTime: profile.data.workout_reminder_time,
    }).catch(() => {
      // Best-effort -- a failed (re)schedule shouldn't crash the app; the
      // user can still see/toggle reminders in Settings and try again.
    });
  }, [profile.data, mealSlots.data, activePlan.data]);
}
