-- Makes the `screenshots` bucket private: users can add and view files only in
-- their own `{user id}/` folder, limited to the types and size that
-- lib/storage/screenshots.ts allows.
--
-- Run it only once the app version that signs screenshot links is live, and
-- after prisma/convert-screenshot-paths.ts. Older versions link to public URLs,
-- which stop working here. The existing upload policy already covers inserts.

update storage.buckets
set public = false,
    file_size_limit = 10485760,
    allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp']
where id = 'screenshots';

drop policy if exists "Public read screenshots 1ym93gt_0" on storage.objects;

create policy "Users can view own screenshots" on storage.objects
  for select to authenticated
  using (bucket_id = 'screenshots' and (storage.foldername(name))[1] = (select auth.uid())::text);
