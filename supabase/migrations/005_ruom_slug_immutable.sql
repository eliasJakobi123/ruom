-- Ruom slug is immutable: one Ruom = one permanent share link. Updates must not change slug.

CREATE OR REPLACE FUNCTION public.ruom_slug_immutable()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.slug IS DISTINCT FROM NEW.slug THEN
    NEW.slug := OLD.slug;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = '';

DROP TRIGGER IF EXISTS ruom_slug_immutable_trigger ON public.ruoms;
CREATE TRIGGER ruom_slug_immutable_trigger
  BEFORE UPDATE ON public.ruoms
  FOR EACH ROW
  EXECUTE FUNCTION public.ruom_slug_immutable();

COMMENT ON FUNCTION public.ruom_slug_immutable() IS 'Keeps ruoms.slug unchanged on UPDATE so the share link stays stable.';
