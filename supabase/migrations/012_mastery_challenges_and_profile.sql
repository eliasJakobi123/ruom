-- Ruom Mastery: auto-complete triggers for first_room, send_it, first_reply
-- Reward bytes: first_room 250MB, send_it 500MB, first_reply 500MB

CREATE OR REPLACE FUNCTION public.complete_mastery_challenge(
  p_user_id UUID,
  p_challenge_id TEXT,
  p_reward_bytes BIGINT DEFAULT 0
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO public.mastery_progress (user_id, challenge_id)
  VALUES (p_user_id, p_challenge_id)
  ON CONFLICT (user_id, challenge_id) DO NOTHING;

  IF FOUND THEN
    IF p_reward_bytes > 0 THEN
      UPDATE public.user_storage
      SET earned_bytes = earned_bytes + p_reward_bytes,
          updated_at = now()
      WHERE user_id = p_user_id;
    END IF;
    INSERT INTO public.notifications (user_id, type, payload)
    VALUES (
      p_user_id,
      'mastery_complete',
      jsonb_build_object('challenge_id', p_challenge_id)
    );
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- First Ruom: when user creates their first ruom
CREATE OR REPLACE FUNCTION public.trigger_mastery_first_room()
RETURNS TRIGGER AS $$
DECLARE
  ruom_count INT;
BEGIN
  SELECT COUNT(*) INTO ruom_count
  FROM public.ruoms
  WHERE owner_id = NEW.owner_id;

  IF ruom_count = 1 THEN
    PERFORM public.complete_mastery_challenge(NEW.owner_id, 'first_room', 262144000);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

DROP TRIGGER IF EXISTS mastery_first_room ON public.ruoms;
CREATE TRIGGER mastery_first_room
  AFTER INSERT ON public.ruoms
  FOR EACH ROW EXECUTE FUNCTION public.trigger_mastery_first_room();

-- Send It: when user sends first ruom to a contact (inbox_items)
CREATE OR REPLACE FUNCTION public.trigger_mastery_send_it()
RETURNS TRIGGER AS $$
DECLARE
  send_count INT;
BEGIN
  SELECT COUNT(*) INTO send_count
  FROM public.inbox_items
  WHERE sender_id = NEW.sender_id;

  IF send_count = 1 THEN
    PERFORM public.complete_mastery_challenge(NEW.sender_id, 'send_it', 524288000);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

DROP TRIGGER IF EXISTS mastery_send_it ON public.inbox_items;
CREATE TRIGGER mastery_send_it
  AFTER INSERT ON public.inbox_items
  FOR EACH ROW EXECUTE FUNCTION public.trigger_mastery_send_it();

-- First Reply: when someone (not owner) comments on owner's ruom for the first time
CREATE OR REPLACE FUNCTION public.trigger_mastery_first_reply()
RETURNS TRIGGER AS $$
DECLARE
  owner_uuid UUID;
  other_comment_count INT;
BEGIN
  SELECT owner_id INTO owner_uuid
  FROM public.ruoms
  WHERE id = NEW.ruom_id;

  IF owner_uuid IS NULL OR NEW.user_id = owner_uuid THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*) INTO other_comment_count
  FROM public.ruom_comments c
  JOIN public.ruoms r ON r.id = c.ruom_id
  WHERE r.owner_id = owner_uuid
    AND c.user_id != owner_uuid;

  IF other_comment_count = 1 THEN
    PERFORM public.complete_mastery_challenge(owner_uuid, 'first_reply', 524288000);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

DROP TRIGGER IF EXISTS mastery_first_reply ON public.ruom_comments;
CREATE TRIGGER mastery_first_reply
  AFTER INSERT ON public.ruom_comments
  FOR EACH ROW EXECUTE FUNCTION public.trigger_mastery_first_reply();

-- RPC for completing social post challenges (called from Edge Function after URL verification)
CREATE OR REPLACE FUNCTION public.complete_mastery_social_post(
  p_user_id UUID,
  p_challenge_id TEXT
)
RETURNS JSONB AS $$
DECLARE
  reward_bytes BIGINT;
BEGIN
  IF p_challenge_id NOT IN ('post_x', 'post_linkedin') THEN
    RETURN jsonb_build_object('error', 'Invalid challenge');
  END IF;

  reward_bytes := CASE p_challenge_id
    WHEN 'post_x' THEN 1073741824
    WHEN 'post_linkedin' THEN 1073741824
    ELSE 0
  END;

  PERFORM public.complete_mastery_challenge(p_user_id, p_challenge_id, reward_bytes);
  RETURN jsonb_build_object('success', true);
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('error', SQLERRM);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

GRANT EXECUTE ON FUNCTION public.complete_mastery_social_post(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_mastery_social_post(UUID, TEXT) TO service_role;
