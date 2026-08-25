-- Denormalized display copy of the client's email at invite time --
-- profiles has no email column (it lives in auth.users, not exposed via
-- PostgREST), so without this the coach's client list would have nothing
-- human-readable to show per client.
alter table public.coach_client_links add column client_email text not null default '';
alter table public.coach_client_links alter column client_email drop default;
