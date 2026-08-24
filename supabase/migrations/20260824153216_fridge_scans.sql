-- extracted_ingredients is the raw AI output; reviewed_ingredients is the
-- user-confirmed list (null until reviewed) -- only the latter ever feeds
-- meal generation. photo_retained defaults false: delete-after-extraction
-- unless the user opts to keep it.
create table public.fridge_scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  photo_paths text[] not null default '{}',
  photo_retained boolean not null default false,
  extracted_ingredients jsonb not null default '[]',
  reviewed_ingredients jsonb,
  reviewed_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.fridge_scans enable row level security;

create policy "users can read own fridge scans"
  on public.fridge_scans for select using (auth.uid() = user_id);
create policy "users can insert own fridge scans"
  on public.fridge_scans for insert with check (auth.uid() = user_id);
create policy "users can update own fridge scans"
  on public.fridge_scans for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users can delete own fridge scans"
  on public.fridge_scans for delete using (auth.uid() = user_id);

create trigger set_updated_at
  before update on public.fridge_scans
  for each row execute function public.set_updated_at();
