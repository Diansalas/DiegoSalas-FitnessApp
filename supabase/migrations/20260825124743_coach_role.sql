-- Adds 'coach' as a third role alongside 'user'/'admin'. No self-service
-- path to become one -- prevent_role_self_escalation (generic, not
-- admin-specific) already blocks any self-changed role value; an admin
-- sets this via the new Back Office user-management screen.
alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role = any (array['user'::text, 'admin'::text, 'coach'::text]));

-- Admins can change any profile's role (the existing self-update policy is
-- unaffected -- a user can still update their own non-role fields, and
-- prevent_role_self_escalation still blocks them from touching their own
-- role even through this path since that trigger fires on every update
-- regardless of which policy allowed it).
create policy "admins can update any profile"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
