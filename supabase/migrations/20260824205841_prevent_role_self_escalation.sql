-- profiles' existing UPDATE policy (auth.uid() = id, no `with check`) lets
-- any authenticated user set their own role to 'admin' via a normal client
-- update -- there's no UI for this, but nothing server-side stopped a
-- direct API call either. Silently reverts the role change instead of
-- raising a hard error, so it doesn't break other legitimate fields being
-- updated in the same call (a user has no reason to ever touch this field).
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role <> old.role and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end;
$$;

create trigger prevent_role_self_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_self_escalation();
