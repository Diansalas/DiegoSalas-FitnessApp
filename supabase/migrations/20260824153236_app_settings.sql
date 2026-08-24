-- Versioned back-office config. "Revert" = insert a new row with the old
-- value and flip is_active -- never mutate value in place. Deliberately no
-- delete policy: history is permanent under default-deny.
create table public.app_settings (
  id uuid primary key default gen_random_uuid(),
  setting_key text not null,
  value jsonb not null,
  description text,
  is_active boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index app_settings_one_active_per_key
  on public.app_settings (setting_key) where (is_active);

alter table public.app_settings enable row level security;

create policy "authenticated users can read app settings"
  on public.app_settings for select
  to authenticated
  using (true);

create policy "admins can insert app settings"
  on public.app_settings for insert
  to authenticated
  with check (public.is_admin());

create policy "admins can update app settings"
  on public.app_settings for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create trigger set_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();
