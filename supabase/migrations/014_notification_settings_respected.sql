-- Notification settings: only insert notifications when the recipient's
-- user_settings allow it. Uses RPCs so we can read other users' settings (SECURITY DEFINER).

-- Helper: return true if we should send a notification of type p_type to p_user_id
CREATE OR REPLACE FUNCTION public.notification_preference_enabled(p_user_id UUID, p_type TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(
    CASE p_type
      WHEN 'invitation' THEN (SELECT notification_invitation FROM public.user_settings WHERE user_id = p_user_id)
      WHEN 'comment' THEN (SELECT notification_comment FROM public.user_settings WHERE user_id = p_user_id)
      WHEN 'chat' THEN (SELECT notification_chat FROM public.user_settings WHERE user_id = p_user_id)
      WHEN 'invitation_accepted' THEN (SELECT notification_invitation_accepted FROM public.user_settings WHERE user_id = p_user_id)
      WHEN 'ruom_opened' THEN (SELECT notification_ruom_opened FROM public.user_settings WHERE user_id = p_user_id)
      ELSE true
    END,
    true
  );
$$;

-- Single notification: caller must be sender; only inserts if recipient's preference allows
CREATE OR REPLACE FUNCTION public.insert_notification(
  p_user_id UUID,
  p_type TEXT,
  p_ruom_id UUID DEFAULT NULL,
  p_comment_id UUID DEFAULT NULL,
  p_sender_id UUID DEFAULT NULL,
  p_payload JSONB DEFAULT '{}'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id UUID;
BEGIN
  IF auth.uid() IS DISTINCT FROM p_sender_id THEN
    RETURN NULL;
  END IF;
  IF NOT public.notification_preference_enabled(p_user_id, p_type) THEN
    RETURN NULL;
  END IF;
  INSERT INTO public.notifications (user_id, type, ruom_id, comment_id, sender_id, payload)
  VALUES (p_user_id, p_type, p_ruom_id, p_comment_id, p_sender_id, p_payload)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

-- Bulk: rows = jsonb array of {user_id, type, ruom_id, comment_id, sender_id, payload}; all sender_id must be auth.uid()
CREATE OR REPLACE FUNCTION public.insert_notifications_bulk(p_rows JSONB)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  r JSONB;
  v_uid UUID := auth.uid();
  n INT := 0;
BEGIN
  IF p_rows IS NULL OR jsonb_array_length(p_rows) = 0 THEN
    RETURN 0;
  END IF;
  FOR r IN SELECT * FROM jsonb_array_elements(p_rows)
  LOOP
    IF (r->>'sender_id')::UUID IS DISTINCT FROM v_uid THEN
      CONTINUE;
    END IF;
    IF NOT public.notification_preference_enabled((r->>'user_id')::UUID, r->>'type') THEN
      CONTINUE;
    END IF;
    INSERT INTO public.notifications (user_id, type, ruom_id, comment_id, sender_id, payload)
    VALUES (
      (r->>'user_id')::UUID,
      r->>'type',
      (r->>'ruom_id')::UUID,
      (r->>'comment_id')::UUID,
      (r->>'sender_id')::UUID,
      COALESCE(r->'payload', '{}')
    );
    n := n + 1;
  END LOOP;
  RETURN n;
END;
$$;

COMMENT ON FUNCTION public.insert_notification(UUID, TEXT, UUID, UUID, UUID, JSONB) IS 'Insert one notification if recipient has that type enabled. Caller must be sender.';
COMMENT ON FUNCTION public.insert_notifications_bulk(JSONB) IS 'Insert multiple notifications; only for recipients who have that type enabled. All senders must be auth.uid().';

GRANT EXECUTE ON FUNCTION public.insert_notification(UUID, TEXT, UUID, UUID, UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.insert_notifications_bulk(JSONB) TO authenticated;

-- accept_invite: only notify inviter if they have notification_invitation_accepted enabled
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

  IF v_invite.invited_by IS NOT NULL
     AND public.notification_preference_enabled(v_invite.invited_by, 'invitation_accepted') THEN
    INSERT INTO public.notifications (user_id, type, ruom_id, sender_id, payload)
    SELECT v_invite.invited_by, 'invitation_accepted', v_invite.ruom_id, v_uid,
           jsonb_build_object('slug', r.slug)
    FROM public.ruoms r WHERE r.id = v_invite.ruom_id;
  END IF;

  RETURN jsonb_build_object('member', to_jsonb(v_member));
END;
$$;

-- Notify ruom owner when someone (else) opens the ruom, if owner has notification_ruom_opened
CREATE OR REPLACE FUNCTION public.notify_ruom_opened()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_owner_id UUID;
BEGIN
  SELECT owner_id INTO v_owner_id FROM public.ruoms WHERE id = NEW.ruom_id;
  IF v_owner_id IS NULL THEN
    RETURN NEW;
  END IF;
  -- Don't notify when the owner themselves is viewing
  IF NEW.viewer_id IS NOT NULL AND NEW.viewer_id = v_owner_id THEN
    RETURN NEW;
  END IF;
  IF NOT public.notification_preference_enabled(v_owner_id, 'ruom_opened') THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.notifications (user_id, type, ruom_id, sender_id, payload)
  SELECT v_owner_id, 'ruom_opened', NEW.ruom_id, NEW.viewer_id,
         jsonb_build_object('slug', r.slug)
  FROM public.ruoms r WHERE r.id = NEW.ruom_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_ruom_view_notify_owner ON public.ruom_views;
CREATE TRIGGER on_ruom_view_notify_owner
  AFTER INSERT ON public.ruom_views
  FOR EACH ROW EXECUTE FUNCTION public.notify_ruom_opened();
