-- workout_plan_day_id is nullable -- ad-hoc/unplanned sessions are still
-- loggable.
create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workout_plan_day_id uuid references public.workout_plan_days (id) on delete set null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.workout_sessions enable row level security;

create policy "users can read own workout sessions"
  on public.workout_sessions for select using (auth.uid() = user_id);
create policy "users can insert own workout sessions"
  on public.workout_sessions for insert with check (auth.uid() = user_id);
create policy "users can update own workout sessions"
  on public.workout_sessions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users can delete own workout sessions"
  on public.workout_sessions for delete using (auth.uid() = user_id);

create trigger set_updated_at
  before update on public.workout_sessions
  for each row execute function public.set_updated_at();
