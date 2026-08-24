-- Flags cardio exercises (duration/distance based) vs strength exercises
-- (sets/reps/weight based). Kept as a boolean rather than repurposing
-- muscle_group so that enum stays meaningful for strength exercises.
alter table public.exercises
  add column is_cardio boolean not null default false;
