-- Ruom Views: visitor name (for ask_for_name) and leave time for dwell duration

ALTER TABLE public.ruom_views
  ADD COLUMN IF NOT EXISTS visitor_name TEXT,
  ADD COLUMN IF NOT EXISTS left_at TIMESTAMPTZ;

COMMENT ON COLUMN public.ruom_views.visitor_name IS 'Name entered by visitor when Ruom has ask_for_name enabled';
COMMENT ON COLUMN public.ruom_views.left_at IS 'When the visitor left the Ruom page; used with viewed_at for dwell time';

-- Allow client to set left_at when visitor leaves (only on rows not yet closed)
DROP POLICY IF EXISTS "Allow setting left_at on open views" ON public.ruom_views;
CREATE POLICY "Allow setting left_at on open views" ON public.ruom_views
  FOR UPDATE USING (left_at IS NULL) WITH CHECK (true);

GRANT UPDATE ON public.ruom_views TO anon;
GRANT UPDATE ON public.ruom_views TO authenticated;
