-- Admin-curated reference list (typeahead + fridge-scan name matching).
-- Deliberately decoupled from each recipe's own free-text ingredient list --
-- see recipes.ingredients (jsonb) for that.
create table public.ingredients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  common_unit text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index ingredients_name_lower_unique on public.ingredients (lower(name));

alter table public.ingredients enable row level security;

create policy "authenticated users can read ingredients"
  on public.ingredients for select
  to authenticated
  using (true);

create policy "admins can insert ingredients"
  on public.ingredients for insert
  to authenticated
  with check (public.is_admin());

create policy "admins can update ingredients"
  on public.ingredients for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "admins can delete ingredients"
  on public.ingredients for delete
  to authenticated
  using (public.is_admin());

create trigger set_updated_at
  before update on public.ingredients
  for each row execute function public.set_updated_at();
