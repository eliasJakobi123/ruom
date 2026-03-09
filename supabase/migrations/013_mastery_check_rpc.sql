-- RPC: Beim Laden der Mastery-Seite prüfen und fehlende Abschlüsse nachtragen.
-- So werden auch Bestandsnutzer und Fälle erkannt, in denen Trigger nicht gefeuert haben.

CREATE OR REPLACE FUNCTION public.check_mastery_challenges(p_user_id UUID)
RETURNS VOID AS $$
DECLARE
  has_first_room BOOLEAN;
  has_send_it BOOLEAN;
  has_first_reply BOOLEAN;
  ruom_count INT;
  send_count INT;
  reply_count INT;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;
  -- Nur eigenes Profil prüfen (bei Aufruf als authenticated)
  IF auth.uid() IS NOT NULL AND auth.uid() != p_user_id THEN
    RETURN;
  END IF;

  -- Bereits abgeschlossene Challenges
  SELECT
    EXISTS (SELECT 1 FROM public.mastery_progress WHERE user_id = p_user_id AND challenge_id = 'first_room'),
    EXISTS (SELECT 1 FROM public.mastery_progress WHERE user_id = p_user_id AND challenge_id = 'send_it'),
    EXISTS (SELECT 1 FROM public.mastery_progress WHERE user_id = p_user_id AND challenge_id = 'first_reply')
  INTO has_first_room, has_send_it, has_first_reply;

  -- First Ruom: mind. 1 Ruom erstellt
  IF NOT has_first_room THEN
    SELECT COUNT(*) INTO ruom_count FROM public.ruoms WHERE owner_id = p_user_id;
    IF ruom_count >= 1 THEN
      PERFORM public.complete_mastery_challenge(p_user_id, 'first_room', 262144000);
    END IF;
  END IF;

  -- Send It: mind. 1 Ruom an Kontakt gesendet
  IF NOT has_send_it THEN
    SELECT COUNT(*) INTO send_count FROM public.inbox_items WHERE sender_id = p_user_id;
    IF send_count >= 1 THEN
      PERFORM public.complete_mastery_challenge(p_user_id, 'send_it', 524288000);
    END IF;
  END IF;

  -- First Reply: mind. 1 Kommentar von jemand anderem in einem eigenen Ruom
  IF NOT has_first_reply THEN
    SELECT COUNT(*) INTO reply_count
    FROM public.ruom_comments c
    JOIN public.ruoms r ON r.id = c.ruom_id
    WHERE r.owner_id = p_user_id AND c.user_id != p_user_id;
    IF reply_count >= 1 THEN
      PERFORM public.complete_mastery_challenge(p_user_id, 'first_reply', 524288000);
    END IF;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

GRANT EXECUTE ON FUNCTION public.check_mastery_challenges(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_mastery_challenges(UUID) TO service_role;
