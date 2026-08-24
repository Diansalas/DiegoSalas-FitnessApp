-- Shared extensions and helper functions used by every future migration.

create extension if not exists pgcrypto;

-- Auto-updates `updated_at` on any row update. Attach with:
--   create trigger set_updated_at before update on public.<table>
--     for each row execute function public.set_updated_at();
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
