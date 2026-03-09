-- Add cover gradient to ruoms (optional full-width gradient above hero)
ALTER TABLE public.ruoms
  ADD COLUMN IF NOT EXISTS cover_gradient TEXT;

COMMENT ON COLUMN public.ruoms.cover_gradient IS 'Gradient id from RUOM_COVER_GRADIENTS. Null = no cover.';
