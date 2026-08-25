-- Local-notification preferences. Meal reminder *times* already exist per
-- user (meal_slots.slot_time) -- only the enable/disable flags are new.
-- Workout reminders have no existing time-of-day column (workout_plan_days
-- only has day_of_week), so a single default reminder time is added here.
alter table public.profiles
  add column meal_reminders_enabled boolean not null default true,
  add column workout_reminders_enabled boolean not null default true,
  add column workout_reminder_time time not null default '18:00';
