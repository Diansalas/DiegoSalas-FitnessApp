insert into storage.buckets (id, name, public)
values
  ('recipe-photos', 'recipe-photos', false),
  ('recipe-videos', 'recipe-videos', false),
  ('exercise-media', 'exercise-media', true),
  ('fridge-scans', 'fridge-scans', false)
on conflict (id) do nothing;

-- recipe-photos / recipe-videos / fridge-scans: user-owned, path prefix is
-- <user_id>/<filename>, matching table-level RLS.
create policy "users can manage own recipe photos"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'recipe-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'recipe-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "users can manage own recipe videos"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'recipe-videos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'recipe-videos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "users can manage own fridge scans"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'fridge-scans' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'fridge-scans' and (storage.foldername(name))[1] = auth.uid()::text);

-- exercise-media: admin-curated shared content, public read, admin-gated
-- write. NOTE: fridge-scans bucket lifecycle (short retention for
-- non-retained photos) is a Phase 2+ TODO -- a scheduled cleanup job, not
-- built here.
create policy "authenticated users can read exercise media"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'exercise-media');

create policy "admins can manage exercise media"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'exercise-media' and public.is_admin())
  with check (bucket_id = 'exercise-media' and public.is_admin());
