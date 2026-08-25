-- Needed for the new Back Office user-management screen (list users, set
-- their role) -- admins could already update any profile's role
-- (20260825124743_coach_role.sql) but had no way to list them first.
create policy "admins can read all profiles"
  on public.profiles for select
  to authenticated
  using (public.is_admin());
