create table public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  split_type text not null check (split_type in ('full_body', 'upper_lower', 'push_pull_legs', 'custom')),
  days_per_week integer not null check (days_per_week between 1 and 7),
  source text not null default 'user_created' check (source in ('ai_coach', 'user_created')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enforces "one active plan per user" at the DB level.
create unique index workout_plans_one_active_per_user
  on public.workout_plans (user_id) where (is_active);

alter table public.workout_plans enable row level security;

create policy "users can read own workout plans"
  on public.workout_plans for select using (auth.uid() = user_id);
create policy "users can insert own workout plans"
  on public.workout_plans for insert with check (auth.uid() = user_id);
create policy "users can update own workout plans"
  on public.workout_plans for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users can delete own workout plans"
  on public.workout_plans for delete using (auth.uid() = user_id);

create trigger set_updated_at
  before update on public.workout_plans
  for each row execute function public.set_updated_at();
