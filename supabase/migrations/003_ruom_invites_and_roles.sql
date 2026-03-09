-- Ruom Invite System: Enterprise-grade roles & member management
-- Roles: owner | admin | editor | viewer

-- ============ ROLE TYPE ============
DO $$ BEGIN
  CREATE TYPE public.ruom_role AS ENUM ('owner', 'admin', 'editor', 'viewer');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

COMMENT ON TYPE public.ruom_role IS 'owner: full control | admin: manage members & settings | editor: edit content | viewer: read-only';

-- ============ RUOM MEMBERS ============
CREATE TABLE IF NOT EXISTS public.ruom_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ruom_id UUID NOT NULL REFERENCES public.ruoms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.ruom_role NOT NULL DEFAULT 'viewer',
  invited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  joined_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(ruom_id, user_id),
  CHECK (role IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS ruom_members_ruom_id ON public.ruom_members(ruom_id);
CREATE INDEX IF NOT EXISTS ruom_members_user_id ON public.ruom_members(user_id);

COMMENT ON TABLE public.ruom_members IS 'Members with assigned roles. Owner is always present via ruoms.owner_id or as member.';

-- ============ RUOM INVITES (pending invitations) ============
DO $$ BEGIN
  CREATE TYPE public.ruom_invite_status AS ENUM ('pending', 'accepted', 'declined', 'expired', 'revoked');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.ruom_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ruom_id UUID NOT NULL REFERENCES public.ruoms(id) ON DELETE CASCADE,
  invitee_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.ruom_role NOT NULL DEFAULT 'editor',
  invited_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token TEXT UNIQUE,
  expires_at TIMESTAMPTZ,
  status public.ruom_invite_status NOT NULL DEFAULT 'pending',
  message TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(ruom_id, invitee_user_id)
);

CREATE INDEX IF NOT EXISTS ruom_invites_ruom_id ON public.ruom_invites(ruom_id);
CREATE INDEX IF NOT EXISTS ruom_invites_invitee ON public.ruom_invites(invitee_user_id);
CREATE INDEX IF NOT EXISTS ruom_invites_token ON public.ruom_invites(token) WHERE token IS NOT NULL;
CREATE INDEX IF NOT EXISTS ruom_invites_status ON public.ruom_invites(status) WHERE status = 'pending';

-- ============ HELPER: Get user role in ruom ============
CREATE OR REPLACE FUNCTION public.get_ruom_role(p_ruom_id UUID, p_user_id UUID)
RETURNS public.ruom_role AS $$
DECLARE
  v_owner_id UUID;
  v_member_role public.ruom_role;
BEGIN
  IF p_user_id IS NULL THEN RETURN NULL; END IF;

  SELECT owner_id INTO v_owner_id FROM public.ruoms WHERE id = p_ruom_id;
  IF v_owner_id = p_user_id THEN RETURN 'owner'::public.ruom_role; END IF;

  SELECT role INTO v_member_role FROM public.ruom_members
  WHERE ruom_id = p_ruom_id AND user_id = p_user_id;
  RETURN v_member_role;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '';

-- ============ HELPER: Can user manage members? (owner or admin) ============
CREATE OR REPLACE FUNCTION public.can_manage_ruom_members(p_ruom_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN public.get_ruom_role(p_ruom_id, p_user_id) IN ('owner', 'admin');
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '';

-- ============ HELPER: Can user edit ruom content? (owner, admin, editor) ============
CREATE OR REPLACE FUNCTION public.can_edit_ruom(p_ruom_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN public.get_ruom_role(p_ruom_id, p_user_id) IN ('owner', 'admin', 'editor');
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '';

-- ============ HELPER: Is user member or owner? ============
CREATE OR REPLACE FUNCTION public.is_ruom_member(p_ruom_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN public.get_ruom_role(p_ruom_id, p_user_id) IS NOT NULL;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '';

-- ============ TRIGGER: Add owner as member on ruom creation ============
CREATE OR REPLACE FUNCTION public.handle_new_ruom_member()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.ruom_members (ruom_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'owner'::public.ruom_role)
  ON CONFLICT (ruom_id, user_id) DO UPDATE SET role = 'owner'::public.ruom_role;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

DROP TRIGGER IF EXISTS on_ruom_created_add_owner ON public.ruoms;
CREATE TRIGGER on_ruom_created_add_owner
  AFTER INSERT ON public.ruoms
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_ruom_member();

-- Backfill: Add existing owners to ruom_members
INSERT INTO public.ruom_members (ruom_id, user_id, role)
SELECT id, owner_id, 'owner'::public.ruom_role FROM public.ruoms
ON CONFLICT (ruom_id, user_id) DO NOTHING;

-- ============ RLS: ruom_members ============
ALTER TABLE public.ruom_members ENABLE ROW LEVEL SECURITY;

-- Members can view other members of ruoms they belong to
DROP POLICY IF EXISTS "Members can view ruom members" ON public.ruom_members;
CREATE POLICY "Members can view ruom members" ON public.ruom_members
  FOR SELECT USING (
    public.is_ruom_member(ruom_id, auth.uid()) OR
    EXISTS (SELECT 1 FROM public.ruoms r WHERE r.id = ruom_id AND r.owner_id = auth.uid())
  );

-- Owner/admin can insert members (invite); invitee can insert self when accepting
DROP POLICY IF EXISTS "Admins can insert ruom members" ON public.ruom_members;
CREATE POLICY "Admins can insert ruom members" ON public.ruom_members
  FOR INSERT WITH CHECK (
    public.can_manage_ruom_members(ruom_id, auth.uid()) OR
    (user_id = auth.uid() AND EXISTS (
      SELECT 1 FROM public.ruom_invites i
      WHERE i.ruom_id = ruom_members.ruom_id AND i.invitee_user_id = auth.uid() AND i.status = 'pending'
    ))
  );

-- Owner/admin can update members (change role)
DROP POLICY IF EXISTS "Admins can update ruom members" ON public.ruom_members;
CREATE POLICY "Admins can update ruom members" ON public.ruom_members
  FOR UPDATE USING (public.can_manage_ruom_members(ruom_id, auth.uid()));

-- Owner/admin can delete members (remove)
DROP POLICY IF EXISTS "Admins can delete ruom members" ON public.ruom_members;
CREATE POLICY "Admins can delete ruom members" ON public.ruom_members
  FOR DELETE USING (public.can_manage_ruom_members(ruom_id, auth.uid()));

-- ============ RLS: ruom_invites ============
ALTER TABLE public.ruom_invites ENABLE ROW LEVEL SECURITY;

-- Invitee can see their own invites; admins can see all invites for their ruom
DROP POLICY IF EXISTS "Users can view relevant invites" ON public.ruom_invites;
CREATE POLICY "Users can view relevant invites" ON public.ruom_invites
  FOR SELECT USING (
    invitee_user_id = auth.uid() OR
    public.can_manage_ruom_members(ruom_id, auth.uid())
  );

-- Only owner/admin can create invites
DROP POLICY IF EXISTS "Admins can create invites" ON public.ruom_invites;
CREATE POLICY "Admins can create invites" ON public.ruom_invites
  FOR INSERT WITH CHECK (public.can_manage_ruom_members(ruom_id, auth.uid()));

-- Owner/admin can update (revoke, etc.); invitee can update (accept/decline)
DROP POLICY IF EXISTS "Admins or invitee can update invites" ON public.ruom_invites;
CREATE POLICY "Admins or invitee can update invites" ON public.ruom_invites
  FOR UPDATE USING (
    public.can_manage_ruom_members(ruom_id, auth.uid()) OR
    invitee_user_id = auth.uid()
  );

-- Only owner/admin can delete invites
DROP POLICY IF EXISTS "Admins can delete invites" ON public.ruom_invites;
CREATE POLICY "Admins can delete invites" ON public.ruom_invites
  FOR DELETE USING (public.can_manage_ruom_members(ruom_id, auth.uid()));

-- ============ UPDATE RLS: ruoms (allow editors to update, only owner can delete) ============
DROP POLICY IF EXISTS "Users can manage own ruoms" ON public.ruoms;
DROP POLICY IF EXISTS "Users can create own ruoms" ON public.ruoms;
DROP POLICY IF EXISTS "Owners and editors can update ruoms" ON public.ruoms;
DROP POLICY IF EXISTS "Only owner can delete ruoms" ON public.ruoms;

CREATE POLICY "Users can create own ruoms" ON public.ruoms
  FOR INSERT WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owners and editors can update ruoms" ON public.ruoms
  FOR UPDATE USING (
    owner_id = auth.uid() OR public.can_edit_ruom(id, auth.uid())
  );

CREATE POLICY "Only owner can delete ruoms" ON public.ruoms
  FOR DELETE USING (owner_id = auth.uid());

-- ============ UPDATE RLS: ruom_spaces ============
DROP POLICY IF EXISTS "Users can manage spaces of own ruoms" ON public.ruom_spaces;
DROP POLICY IF EXISTS "Spaces viewable for shared ruoms" ON public.ruom_spaces;
DROP POLICY IF EXISTS "Editors can manage ruom spaces" ON public.ruom_spaces;

CREATE POLICY "Editors can manage ruom spaces" ON public.ruom_spaces
  FOR ALL USING (public.can_edit_ruom(ruom_id, auth.uid()));

CREATE POLICY "Spaces viewable for shared ruoms" ON public.ruom_spaces
  FOR SELECT USING (true);

-- ============ UPDATE RLS: ruom_files ============
DROP POLICY IF EXISTS "Users can manage files of own ruoms" ON public.ruom_files;
DROP POLICY IF EXISTS "Editors can manage ruom files" ON public.ruom_files;

CREATE POLICY "Editors can manage ruom files" ON public.ruom_files
  FOR ALL USING (public.can_edit_ruom(ruom_id, auth.uid()));

-- ============ GRANTS ============
GRANT EXECUTE ON FUNCTION public.get_ruom_role(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_manage_ruom_members(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_edit_ruom(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_ruom_member(UUID, UUID) TO authenticated;
