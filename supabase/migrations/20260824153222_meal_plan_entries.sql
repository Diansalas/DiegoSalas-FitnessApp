-- meal_slot_id uses "on delete restrict" -- deleting a slot with planning
-- history must go through the meal_slots.is_active deactivation path
-- instead of a hard delete that would orphan this table.
create table public.meal_plan_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  meal_plan_day_id uuid not null references public.meal_plan_days (id) on delete cascade,
  meal_slot_id uuid not null references public.meal_slots (id) on delete restrict,
  recipe_id uuid references public.recipes (id) on delete set null,
  ingredients_to_buy jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (meal_plan_day_id, meal_slot_id)
);

alter table public.meal_plan_entries enable row level security;

create policy "users can read own meal plan entries"
  on public.meal_plan_entries for select using (auth.uid() = user_id);
create policy "users can insert own meal plan entries"
  on public.meal_plan_entries for insert with check (auth.uid() = user_id);
create policy "users can update own meal plan entries"
  on public.meal_plan_entries for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users can delete own meal plan entries"
  on public.meal_plan_entries for delete using (auth.uid() = user_id);

create trigger set_updated_at
  before update on public.meal_plan_entries
  for each row execute function public.set_updated_at();
