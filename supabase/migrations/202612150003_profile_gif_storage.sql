-- Profile GIF storage for Apple Book.
-- Apply after the Chronicle table-name migration.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-gifs', 'profile-gifs', true, 5242880, array['image/gif'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Profile GIFs are readable by authenticated members" on storage.objects;
create policy "Profile GIFs are readable by authenticated members"
on storage.objects for select
to authenticated
using (bucket_id = 'profile-gifs');

drop policy if exists "Members upload GIFs to their own profile folder" on storage.objects;
create policy "Members upload GIFs to their own profile folder"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'profile-gifs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Members update GIFs in their own profile folder" on storage.objects;
create policy "Members update GIFs in their own profile folder"
on storage.objects for update
to authenticated
using (
  bucket_id = 'profile-gifs'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'profile-gifs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Members delete GIFs in their own profile folder" on storage.objects;
create policy "Members delete GIFs in their own profile folder"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'profile-gifs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

commit;
