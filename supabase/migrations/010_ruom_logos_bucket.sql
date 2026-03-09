-- Storage bucket for Ruom logos (user_logo_url)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'ruom-logos',
  'ruom-logos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload logos
DROP POLICY IF EXISTS "ruom_logos_insert" ON storage.objects;
CREATE POLICY "ruom_logos_insert"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'ruom-logos');

-- Public read (logos are public)
DROP POLICY IF EXISTS "ruom_logos_select" ON storage.objects;
CREATE POLICY "ruom_logos_select"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'ruom-logos');

-- Authenticated can update/delete (for logo replacement)
DROP POLICY IF EXISTS "ruom_logos_update" ON storage.objects;
CREATE POLICY "ruom_logos_update"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'ruom-logos');

DROP POLICY IF EXISTS "ruom_logos_delete" ON storage.objects;
CREATE POLICY "ruom_logos_delete"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'ruom-logos');
