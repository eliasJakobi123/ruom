-- Ruom password: store only bcrypt hash, never plain text. Verify via RPC so password never exposed to client.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Add hash column and computed "has_password" for clients (so they never need the hash)
ALTER TABLE public.ruoms
  ADD COLUMN IF NOT EXISTS ruom_password_hash TEXT;

-- Migrate existing plain passwords to bcrypt (if column ruom_password still exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'ruoms' AND column_name = 'ruom_password'
  ) THEN
    UPDATE public.ruoms
    SET ruom_password_hash = crypt(ruom_password, gen_salt('bf'))
    WHERE ruom_password IS NOT NULL AND (ruom_password_hash IS NULL OR ruom_password_hash = '');
    ALTER TABLE public.ruoms DROP COLUMN ruom_password;
  END IF;
END $$;

-- Allow clients to know "is protected" without exposing the hash
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'ruoms' AND column_name = 'has_password'
  ) THEN
    ALTER TABLE public.ruoms
      ADD COLUMN has_password BOOLEAN GENERATED ALWAYS AS (ruom_password_hash IS NOT NULL AND ruom_password_hash <> '') STORED;
  END IF;
END $$;

-- RPC: verify visitor password (callable by anyone; only returns true/false)
CREATE OR REPLACE FUNCTION public.verify_ruom_password(ruom_slug TEXT, input_password TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  stored_hash TEXT;
BEGIN
  IF ruom_slug IS NULL OR input_password IS NULL OR input_password = '' THEN
    RETURN FALSE;
  END IF;
  SELECT ruom_password_hash INTO stored_hash
  FROM public.ruoms
  WHERE slug = ruom_slug AND ruom_password_hash IS NOT NULL AND ruom_password_hash <> '';
  IF stored_hash IS NULL THEN
    RETURN FALSE;
  END IF;
  -- Constant-time comparison via crypt (same input => same output)
  RETURN (crypt(input_password, stored_hash) = stored_hash);
END;
$$;

-- RPC: set/clear password (callable only by ruom owner/admin/editor via RLS or check inside)
CREATE OR REPLACE FUNCTION public.set_ruom_password(ruom_id UUID, new_password TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID;
BEGIN
  uid := auth.uid();
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  -- Only owner/admin/editor may set password (same as update ruom)
  IF public.get_ruom_role(ruom_id, uid) NOT IN ('owner', 'admin', 'editor') THEN
    RAISE EXCEPTION 'No permission to set password for this Ruom';
  END IF;
  IF new_password IS NULL OR trim(new_password) = '' THEN
    UPDATE public.ruoms SET ruom_password_hash = NULL, updated_at = now() WHERE id = set_ruom_password.ruom_id;
  ELSE
    UPDATE public.ruoms SET ruom_password_hash = crypt(trim(new_password), gen_salt('bf')), updated_at = now() WHERE id = set_ruom_password.ruom_id;
  END IF;
END;
$$;

-- Allow anon and authenticated to call verify (for visitors)
GRANT EXECUTE ON FUNCTION public.verify_ruom_password(TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.verify_ruom_password(TEXT, TEXT) TO authenticated;

-- Only authenticated can set password (function checks role)
GRANT EXECUTE ON FUNCTION public.set_ruom_password(UUID, TEXT) TO authenticated;

COMMENT ON FUNCTION public.verify_ruom_password IS 'Verify visitor password for a ruom by slug. Returns true/false. Password never leaves server.';
COMMENT ON FUNCTION public.set_ruom_password IS 'Set or clear ruom password (owner/admin/editor). Passwords stored as bcrypt hash only.';
