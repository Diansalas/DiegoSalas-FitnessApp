-- weight_kg is a first-class typed column since it's what the nutrition
-- calc reads every time (latest row by measured_at). body_measurements
-- holds everything else so new measurement types never require a migration.
create table public.measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  measured_at timestamptz not null default now(),
  weight_kg numeric(6,2) check (weight_kg is null or weight_kg > 0),
  body_measurements jsonb,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.measurements enable row level security;

create policy "users can read own measurements"
  on public.measurements for select using (auth.uid() = user_id);
create policy "users can insert own measurements"
  on public.measurements for insert with check (auth.uid() = user_id);
create policy "users can update own measurements"
  on public.measurements for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users can delete own measurements"
  on public.measurements for delete using (auth.uid() = user_id);

create trigger set_updated_at
  before update on public.measurements
  for each row execute function public.set_updated_at();
