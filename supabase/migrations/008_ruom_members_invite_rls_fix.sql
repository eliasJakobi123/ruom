-- Fix: Invitee accepting invite was blocked by RLS on ruom_members.
-- Use an RPC instead of direct insert: the function runs as SECURITY DEFINER,
-- bypasses RLS, and enforces that only the invitee can accept their own invite.

CREATE OR REPLACE FUNCTION public.accept_invite(p_invite_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_invite RECORD;
  v_member RECORD;
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'Not authenticated');
  END IF;

  SELECT id, ruom_id, invitee_user_id, role, invited_by, expires_at, status
  INTO v_invite
  FROM public.ruom_invites
  WHERE id = p_invite_id AND invitee_user_id = v_uid AND status = 'pending';

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Invite not found or expired');
  END IF;

  IF v_invite.expires_at IS NOT NULL AND v_invite.expires_at < now() THEN
    UPDATE public.ruom_invites SET status = 'expired' WHERE id = p_invite_id;
    RETURN jsonb_build_object('error', 'Invite expired');
  END IF;

  INSERT INTO public.ruom_members (ruom_id, user_id, role, invited_by)
  VALUES (v_invite.ruom_id, v_uid, v_invite.role, v_invite.invited_by)
  ON CONFLICT (ruom_id, user_id) DO UPDATE SET role = v_invite.role
  RETURNING * INTO v_member;

  UPDATE public.ruom_invites
  SET status = 'accepted', updated_at = now()
  WHERE id = p_invite_id;

  IF v_invite.invited_by IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, type, ruom_id, sender_id, payload)
    SELECT v_invite.invited_by, 'invitation_accepted', v_invite.ruom_id, v_uid,
           jsonb_build_object('slug', r.slug)
    FROM public.ruoms r WHERE r.id = v_invite.ruom_id;
  END IF;

  RETURN jsonb_build_object('member', to_jsonb(v_member));
END;
$$;

COMMENT ON FUNCTION public.accept_invite(UUID) IS 'Accept an invite. Caller must be the invitee. Returns { member } or { error }';

GRANT EXECUTE ON FUNCTION public.accept_invite(UUID) TO authenticated;
