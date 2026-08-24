-- weight_kg is canonical metric storage regardless of the user's display
-- unit preference (converted at the UI layer). workout_plan_exercise_id
-- links a log back to its prescription -- this is what makes the
-- progressive-overload/deload rules derivable from history via a query,
-- with no extra stateful tracking table.
create table public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  workout_session_id uuid not null references public.workout_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  workout_plan_exercise_id uuid references public.workout_plan_exercises (id) on delete set null,
  set_number integer not null check (set_number > 0),
  reps integer not null check (reps >= 0),
  weight_kg numeric(6,2) not null check (weight_kg >= 0),
  rpe numeric(3,1) check (rpe is null or (rpe between 1 and 10)),
  notes text,
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workout_session_id, exercise_id, set_number)
);

alter table public.exercise_logs enable row level security;

create policy "users can read own exercise logs"
  on public.exercise_logs for select using (auth.uid() = user_id);
create policy "users can insert own exercise logs"
  on public.exercise_logs for insert with check (auth.uid() = user_id);
create policy "users can update own exercise logs"
  on public.exercise_logs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users can delete own exercise logs"
  on public.exercise_logs for delete using (auth.uid() = user_id);

create trigger set_updated_at
  before update on public.exercise_logs
  for each row execute function public.set_updated_at();
