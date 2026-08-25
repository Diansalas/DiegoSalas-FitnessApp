-- profiles had no email column (email lives in auth.users, not exposed via
-- PostgREST/RLS) -- needed so the new admin user-management screen (and
-- anywhere else needing to show "who is this user") has something
-- human-readable without a service-role lookup every time.
alter table public.profiles add column email text;

-- Backfill existing rows -- this migration runs with elevated privileges
-- and can join auth.users directly, unlike any client-side RLS query ever
-- could.
update public.profiles p set email = u.email from auth.users u where u.id = p.id;

alter table public.profiles alter column email set not null;

-- Keep it populated going forward.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email);
  return new;
end;
$$;
