-- Mirrors the exercise_logs cardio-support migration: a prescribed exercise
-- is either strength (sets/reps/rest targets) or cardio (duration/distance
-- targets), never neither.
alter table public.workout_plan_exercises
  alter column target_sets drop not null,
  alter column target_reps_min drop not null,
  alter column target_reps_max drop not null,
  alter column target_rest_seconds drop not null,
  add column target_duration_seconds integer,
  add column target_distance_km numeric(6,2);

alter table public.workout_plan_exercises
  add constraint workout_plan_exercises_target_duration_seconds_check
    check (target_duration_seconds is null or target_duration_seconds > 0),
  add constraint workout_plan_exercises_target_distance_km_check
    check (target_distance_km is null or target_distance_km > 0),
  add constraint workout_plan_exercises_strength_or_cardio_check
    check (
      (target_sets is not null and target_reps_min is not null
        and target_reps_max is not null and target_rest_seconds is not null)
      or target_duration_seconds is not null
    );
