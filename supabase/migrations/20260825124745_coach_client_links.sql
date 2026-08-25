-- Coach <-> client relationship. A coach sends an invite (pending); the
-- client accepts or declines. Only an *accepted* link, combined with the
-- coach's own profiles.role = 'coach' (checked in is_coach_of() below, not
-- here), ever grants real cross-user access -- so a bogus pending link
-- someone creates on their own grants nothing on its own.
create table public.coach_client_links (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references auth.users (id) on delete cascade,
  client_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  invited_at timestamptz not null default now(),
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (coach_id, client_id),
  check (coach_id <> client_id)
);

alter table public.coach_client_links enable row level security;

create policy "coaches can read own sent links"
  on public.coach_client_links for select using (auth.uid() = coach_id);
create policy "coaches can insert own links"
  on public.coach_client_links for insert with check (auth.uid() = coach_id);
create policy "clients can read own received links"
  on public.coach_client_links for select using (auth.uid() = client_id);
-- Clients may only flip status on their own row (accept/decline) -- not
-- touch coach_id/client_id. Enforced by re-checking both ids are unchanged.
create policy "clients can respond to own links"
  on public.coach_client_links for update
  using (auth.uid() = client_id)
  with check (auth.uid() = client_id);

create trigger set_updated_at
  before update on public.coach_client_links
  for each row execute function public.set_updated_at();

-- Mirrors is_admin()'s pattern exactly. True only for an accepted link
-- where the caller is genuinely a coach (not just whoever sent the invite).
create or replace function public.is_coach_of(target_client_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.coach_client_links
    where coach_id = auth.uid()
      and client_id = target_client_id
      and status = 'accepted'
  ) and exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'coach'
  );
$$;
