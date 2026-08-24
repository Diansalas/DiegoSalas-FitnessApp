create table public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  photo_path text not null,
  taken_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.progress_photos enable row level security;

create policy "users can read own progress photos"
  on public.progress_photos for select using (auth.uid() = user_id);
create policy "users can insert own progress photos"
  on public.progress_photos for insert with check (auth.uid() = user_id);
create policy "users can update own progress photos"
  on public.progress_photos for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users can delete own progress photos"
  on public.progress_photos for delete using (auth.uid() = user_id);

create trigger set_updated_at
  before update on public.progress_photos
  for each row execute function public.set_updated_at();

insert into storage.buckets (id, name, public)
values ('progress-photos', 'progress-photos', false)
on conflict (id) do nothing;

create policy "users can manage own progress photos in storage"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text);
