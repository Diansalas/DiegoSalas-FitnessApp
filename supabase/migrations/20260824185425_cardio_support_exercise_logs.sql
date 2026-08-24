-- Cardio logs don't have reps/weight -- they have duration/distance instead.
-- reps/weight_kg's existing `>= 0` checks already pass on null (a null
-- comparison is never false), so only the new columns need their own
-- checks, plus a guard ensuring every log is meaningfully either a
-- strength set or a cardio entry, never neither.
alter table public.exercise_logs
  alter column reps drop not null,
  alter column weight_kg drop not null,
  add column duration_seconds integer,
  add column distance_km numeric(6,2);

alter table public.exercise_logs
  add constraint exercise_logs_duration_seconds_check
    check (duration_seconds is null or duration_seconds > 0),
  add constraint exercise_logs_distance_km_check
    check (distance_km is null or distance_km > 0),
  add constraint exercise_logs_strength_or_cardio_check
    check ((reps is not null and weight_kg is not null) or duration_seconds is not null);
