-- adjustment_reasoning is not null -- enforces "always show the reasoning
-- behind the suggested adjustment" at the schema level.
create table public.ai_coach_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  checkin_date date not null default current_date,
  reported_missed_sessions integer not null default 0 check (reported_missed_sessions >= 0),
  reported_fatigue_level text check (reported_fatigue_level in ('low', 'moderate', 'high')),
  updated_goal text check (updated_goal in ('fat_loss', 'maintenance', 'muscle_gain', 'strength', 'general_fitness')),
  updated_training_days_per_week integer check (updated_training_days_per_week is null or updated_training_days_per_week between 1 and 7),
  adjustment_type text not null check (adjustment_type in ('progress', 'hold', 'deload', 'reduce')),
  adjustment_reasoning text not null,
  resulting_workout_plan_id uuid references public.workout_plans (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.ai_coach_checkins enable row level security;

create policy "users can read own ai coach checkins"
  on public.ai_coach_checkins for select using (auth.uid() = user_id);
create policy "users can insert own ai coach checkins"
  on public.ai_coach_checkins for insert with check (auth.uid() = user_id);
create policy "users can update own ai coach checkins"
  on public.ai_coach_checkins for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users can delete own ai coach checkins"
  on public.ai_coach_checkins for delete using (auth.uid() = user_id);

create trigger set_updated_at
  before update on public.ai_coach_checkins
  for each row execute function public.set_updated_at();
