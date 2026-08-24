-- Admin-curated exercise library. is_active is a soft-delete flag: FKs from
-- workout_plan_exercises/exercise_logs use "on delete restrict", so an
-- in-use exercise can't be hard-deleted -- an admin deactivates it instead.
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  muscle_group text not null check (muscle_group in (
    'chest', 'back', 'shoulders', 'biceps', 'triceps',
    'quads', 'hamstrings', 'glutes', 'calves', 'core', 'full_body'
  )),
  equipment text[] not null default '{}',
  demo_video_url text,
  instructions text not null,
  substitute_exercise_id uuid references public.exercises (id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.exercises enable row level security;

create policy "authenticated users can read exercises"
  on public.exercises for select
  to authenticated
  using (true);

create policy "admins can insert exercises"
  on public.exercises for insert
  to authenticated
  with check (public.is_admin());

create policy "admins can update exercises"
  on public.exercises for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "admins can delete exercises"
  on public.exercises for delete
  to authenticated
  using (public.is_admin());

create trigger set_updated_at
  before update on public.exercises
  for each row execute function public.set_updated_at();
