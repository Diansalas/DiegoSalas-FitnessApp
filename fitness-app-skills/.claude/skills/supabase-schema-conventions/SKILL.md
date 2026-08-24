---
name: supabase-schema-conventions
description: Use whenever creating or changing database tables, storage buckets, or RLS policies in Supabase. Defines naming conventions, required columns, migration discipline, and the default-deny RLS rule so the schema stays consistent and secure as it grows.
---

# Supabase schema conventions

## Naming

- Tables: `snake_case`, plural (`recipes`, `workout_sessions`, `exercise_logs`) — pick this once and never mix singular/plural across tables.
- Columns: `snake_case` (`prep_time_minutes`, not `prepTimeMinutes`).
- Foreign keys: `<referenced_table_singular>_id` (`user_id`, `recipe_id`, `workout_plan_id`).

## Required columns on every user-owned table

```
id uuid primary key default gen_random_uuid(),
user_id uuid not null references auth.users(id),
created_at timestamptz not null default now(),
updated_at timestamptz not null default now()
```

Add a standard trigger to auto-update `updated_at` on every update — don't rely on the client to set it.

## RLS: default-deny, always

Enable Row Level Security **the moment a table is created**, in the same migration — never as a follow-up "I'll add policies later" step. Add explicit policies immediately after enabling it:

```sql
alter table public.recipes enable row level security;

create policy "users can read own recipes"
  on public.recipes for select
  using (auth.uid() = user_id);

create policy "users can insert own recipes"
  on public.recipes for insert
  with check (auth.uid() = user_id);

-- repeat for update/delete
```

A table with RLS off, even temporarily during development, is a table any authenticated user can read or write in full. Treat that as a bug, not a shortcut.

## Migrations, not dashboard edits

Every schema change — new table, new column, new policy — goes through a numbered Supabase migration file committed to git. A manual edit made directly in the Supabase dashboard that isn't captured in a migration means the schema can't be reproduced from the repo, which breaks the "everything is recoverable from git" guarantee the rest of this project relies on.

## Storage buckets

Use separate buckets per media type rather than one catch-all bucket: `recipe-photos`, `recipe-videos`, `exercise-media`, `fridge-scans`. Give each bucket its own access policy matching the table-level RLS for the data it belongs to (a user can only read/write files under their own `user_id` path prefix). For `fridge-scans` specifically, pair this with the deletion rule in `fridge-photo-extraction` — files should have a short practical lifetime, not accumulate indefinitely.

## Admin/role field

Add a `role text not null default 'user'` column to `profiles` (values: `user`, `admin`) from Phase 1, even though there's one real user today — this is what `admin-backoffice-ux`'s access-control rule checks, and retrofitting a role system later is far more work than including the column now.
