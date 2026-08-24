-- Used to gate writes on shared/reference tables (ingredients, exercises,
-- app_settings). security definer so it can read profiles.role even though
-- profiles itself has RLS.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;
