-- ingredients is free-text jsonb ({name, quantity}[]) -- AI/users type
-- arbitrary names/quantities that shouldn't be forced through a rigid FK at
-- write time. ingredients_to_buy lives on meal_plan_entries instead, since
-- it's contextual to a specific generation run, not intrinsic to the recipe.
create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  source_type text not null check (source_type in ('generated', 'user_created', 'linked_video')),
  hero_photo_url text,
  prep_time_minutes integer not null check (prep_time_minutes >= 0),
  total_time_minutes integer not null check (total_time_minutes >= prep_time_minutes),
  prep_time_bucket integer not null check (prep_time_bucket in (10, 15, 30, 45, 60)),
  servings integer not null default 1 check (servings > 0),
  calories integer not null check (calories >= 0),
  protein_g integer not null check (protein_g >= 0),
  carb_g integer not null check (carb_g >= 0),
  fat_g integer not null check (fat_g >= 0),
  ingredients jsonb not null default '[]',
  external_video_url text,
  healthy_tags text[] not null default '{}',
  favorited boolean not null default false,
  forked_from_recipe_id uuid references public.recipes (id) on delete set null,
  match_quality text check (match_quality in ('exact', 'close', 'best_available')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (source_type <> 'linked_video' or external_video_url is not null)
);

alter table public.recipes enable row level security;

create policy "users can read own recipes"
  on public.recipes for select using (auth.uid() = user_id);
create policy "users can insert own recipes"
  on public.recipes for insert with check (auth.uid() = user_id);
create policy "users can update own recipes"
  on public.recipes for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users can delete own recipes"
  on public.recipes for delete using (auth.uid() = user_id);

create trigger set_updated_at
  before update on public.recipes
  for each row execute function public.set_updated_at();
