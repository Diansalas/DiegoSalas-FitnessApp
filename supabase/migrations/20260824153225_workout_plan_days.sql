-- day_of_week: 1 = Monday ... 7 = Sunday (ISO 8601).
create table public.workout_plan_days (
  id uuid primary key default gen_random_uuid(),
  workout_plan_id uuid not null references public.workout_plans (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  day_of_week integer not null check (day_of_week between 1 and 7),
  label text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workout_plan_id, day_of_week)
);

alter table public.workout_plan_days enable row level security;

create policy "users can read own workout plan days"
  on public.workout_plan_days for select using (auth.uid() = user_id);
create policy "users can insert own workout plan days"
  on public.workout_plan_days for insert with check (auth.uid() = user_id);
create policy "users can update own workout plan days"
  on public.workout_plan_days for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users can delete own workout plan days"
  on public.workout_plan_days for delete using (auth.uid() = user_id);

create trigger set_updated_at
  before update on public.workout_plan_days
  for each row execute function public.set_updated_at();
