-- unique(user_id) makes this a singleton per user. primary_goal is a
-- slightly broader vocabulary than profiles.goal since coach-driven
-- training goals (strength, general_fitness) aren't 1:1 with diet goals.
create table public.ai_coach_profile (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  training_days_per_week integer not null check (training_days_per_week between 1 and 7),
  session_length_minutes integer not null check (session_length_minutes > 0),
  experience_level text not null check (experience_level in ('beginner', 'intermediate', 'advanced')),
  primary_goal text not null check (primary_goal in ('fat_loss', 'maintenance', 'muscle_gain', 'strength', 'general_fitness')),
  injuries_limitations jsonb not null default '[]',
  equipment_available text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

alter table public.ai_coach_profile enable row level security;

create policy "users can read own ai coach profile"
  on public.ai_coach_profile for select using (auth.uid() = user_id);
create policy "users can insert own ai coach profile"
  on public.ai_coach_profile for insert with check (auth.uid() = user_id);
create policy "users can update own ai coach profile"
  on public.ai_coach_profile for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users can delete own ai coach profile"
  on public.ai_coach_profile for delete using (auth.uid() = user_id);

create trigger set_updated_at
  before update on public.ai_coach_profile
  for each row execute function public.set_updated_at();
