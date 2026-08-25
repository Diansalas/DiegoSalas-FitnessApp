-- Storage for admin-customizable hero/widget background images (Back Office
-- > Appearance) -- public bucket since these are decorative images shown to
-- every user, same pattern as exercise-media.
insert into storage.buckets (id, name, public)
values ('app-images', 'app-images', true)
on conflict (id) do nothing;

create policy "authenticated users can read app images"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'app-images');

create policy "admins can manage app images"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'app-images' and public.is_admin())
  with check (bucket_id = 'app-images' and public.is_admin());
