-- user_id is denormalized here (not derived via EXISTS on recipes) so RLS
-- stays a flat auth.uid() = user_id check, per supabase-schema-conventions.
create table public.recipe_steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  step_order integer not null check (step_order > 0),
  step_text text not null,
  photo_url text,
  video_url text,
  duration_seconds integer check (duration_seconds is null or duration_seconds > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (recipe_id, step_order)
);

alter table public.recipe_steps enable row level security;

create policy "users can read own recipe steps"
  on public.recipe_steps for select using (auth.uid() = user_id);
create policy "users can insert own recipe steps"
  on public.recipe_steps for insert with check (auth.uid() = user_id);
create policy "users can update own recipe steps"
  on public.recipe_steps for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users can delete own recipe steps"
  on public.recipe_steps for delete using (auth.uid() = user_id);

create trigger set_updated_at
  before update on public.recipe_steps
  for each row execute function public.set_updated_at();
