create table public.meal_plan_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, plan_date)
);

alter table public.meal_plan_days enable row level security;

create policy "users can read own meal plan days"
  on public.meal_plan_days for select using (auth.uid() = user_id);
create policy "users can insert own meal plan days"
  on public.meal_plan_days for insert with check (auth.uid() = user_id);
create policy "users can update own meal plan days"
  on public.meal_plan_days for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users can delete own meal plan days"
  on public.meal_plan_days for delete using (auth.uid() = user_id);

create trigger set_updated_at
  before update on public.meal_plan_days
  for each row execute function public.set_updated_at();
