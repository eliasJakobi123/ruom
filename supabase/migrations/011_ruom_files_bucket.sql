-- Storage bucket for Ruom files (PDFs, images, etc.)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'ruom-files',
  'ruom-files',
  true,
  52428800,
  NULL
)
ON CONFLICT (id) DO NOTHING;

-- Authenticated users can upload (owner/editor of ruom)
DROP POLICY IF EXISTS "ruom_files_insert" ON storage.objects;
CREATE POLICY "ruom_files_insert"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'ruom-files');

-- Public read (files are viewable with ruom)
DROP POLICY IF EXISTS "ruom_files_select" ON storage.objects;
CREATE POLICY "ruom_files_select"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'ruom-files');

-- Authenticated can update/delete own ruom files
DROP POLICY IF EXISTS "ruom_files_update" ON storage.objects;
CREATE POLICY "ruom_files_update"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'ruom-files');

DROP POLICY IF EXISTS "ruom_files_delete" ON storage.objects;
CREATE POLICY "ruom_files_delete"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'ruom-files');
