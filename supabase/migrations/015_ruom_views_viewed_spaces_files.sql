-- Track which spaces and files a visitor has opened (for analytics "Opened files & spaces")
ALTER TABLE public.ruom_views
  ADD COLUMN IF NOT EXISTS viewed_space_ids UUID[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS viewed_file_ids UUID[] DEFAULT '{}';

COMMENT ON COLUMN public.ruom_views.viewed_space_ids IS 'Space IDs the visitor has opened during this view session';
COMMENT ON COLUMN public.ruom_views.viewed_file_ids IS 'File IDs the visitor has opened during this view session';

-- Append space_id to viewed_space_ids (deduplicated)
CREATE OR REPLACE FUNCTION public.append_viewed_space(p_view_id UUID, p_space_id UUID)
RETURNS void AS $$
  UPDATE public.ruom_views
  SET viewed_space_ids = (
    SELECT COALESCE(array_agg(DISTINCT x), '{}')
    FROM unnest(COALESCE(viewed_space_ids, '{}') || p_space_id) AS x
  )
  WHERE id = p_view_id AND left_at IS NULL AND p_space_id IS NOT NULL;
$$ LANGUAGE sql SECURITY DEFINER;

-- Append file_id to viewed_file_ids (deduplicated)
CREATE OR REPLACE FUNCTION public.append_viewed_file(p_view_id UUID, p_file_id UUID)
RETURNS void AS $$
  UPDATE public.ruom_views
  SET viewed_file_ids = (
    SELECT COALESCE(array_agg(DISTINCT x), '{}')
    FROM unnest(COALESCE(viewed_file_ids, '{}') || p_file_id) AS x
  )
  WHERE id = p_view_id AND left_at IS NULL AND p_file_id IS NOT NULL;
$$ LANGUAGE sql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.append_viewed_space(UUID, UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.append_viewed_space(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.append_viewed_file(UUID, UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.append_viewed_file(UUID, UUID) TO authenticated;
