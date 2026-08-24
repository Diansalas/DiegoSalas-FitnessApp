create table public.meal_slots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null,
  slot_time time not null,
  calorie_percentage numeric(5,2) check (calorie_percentage is null or (calorie_percentage > 0 and calorie_percentage <= 100)),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, slot_time)
);

alter table public.meal_slots enable row level security;

create policy "users can read own meal slots"
  on public.meal_slots for select using (auth.uid() = user_id);
create policy "users can insert own meal slots"
  on public.meal_slots for insert with check (auth.uid() = user_id);
create policy "users can update own meal slots"
  on public.meal_slots for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users can delete own meal slots"
  on public.meal_slots for delete using (auth.uid() = user_id);

create trigger set_updated_at
  before update on public.meal_slots
  for each row execute function public.set_updated_at();
