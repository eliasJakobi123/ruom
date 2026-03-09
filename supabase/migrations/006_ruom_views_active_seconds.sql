-- Track real engagement: only time when user was active (focus + interaction), not just tab open

ALTER TABLE public.ruom_views
  ADD COLUMN IF NOT EXISTS active_seconds INTEGER NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.ruom_views.active_seconds IS 'Cumulative seconds the visitor was actually active (focus + recent interaction). Used for watch/dwell time instead of raw viewed_at–left_at.';

-- Existing UPDATE policy allows setting left_at; it also allows active_seconds (same policy, WITH CHECK (true)).
