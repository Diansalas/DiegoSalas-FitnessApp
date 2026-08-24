-- notes carries the "here's why this exercise was substituted" explanation
-- workout-programming-rules requires.
create table public.workout_plan_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_plan_day_id uuid not null references public.workout_plan_days (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  exercise_order integer not null check (exercise_order > 0),
  target_sets integer not null check (target_sets > 0),
  target_reps_min integer not null check (target_reps_min > 0),
  target_reps_max integer not null check (target_reps_max >= target_reps_min),
  target_rest_seconds integer not null check (target_rest_seconds >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workout_plan_day_id, exercise_order)
);

alter table public.workout_plan_exercises enable row level security;

create policy "users can read own workout plan exercises"
  on public.workout_plan_exercises for select using (auth.uid() = user_id);
create policy "users can insert own workout plan exercises"
  on public.workout_plan_exercises for insert with check (auth.uid() = user_id);
create policy "users can update own workout plan exercises"
  on public.workout_plan_exercises for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users can delete own workout plan exercises"
  on public.workout_plan_exercises for delete using (auth.uid() = user_id);

create trigger set_updated_at
  before update on public.workout_plan_exercises
  for each row execute function public.set_updated_at();
