-- Ruom Supabase Schema mit Row Level Security (RLS)
-- In Supabase Dashboard: SQL Editor → New Query → Einfügen und Ausführen

-- ============ PROFILES (erweitert auth.users) ============
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Username: nur Kleinbuchstaben, Zahlen, Unterstriche, 3-30 Zeichen
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS username_format;
ALTER TABLE public.profiles ADD CONSTRAINT username_format
  CHECK (username ~ '^[a-z0-9_]{3,30}$');

CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_lower ON public.profiles (lower(username));

-- Trigger: Profil bei neuem User anlegen
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || substr(NEW.id::text, 1, 8)),
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ USER SETTINGS ============
CREATE TABLE IF NOT EXISTS public.user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  theme TEXT DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
  notification_ruom_opened BOOLEAN DEFAULT true,
  notification_comment BOOLEAN DEFAULT true,
  notification_invitation BOOLEAN DEFAULT true,
  notification_invitation_accepted BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============ CONTACTS ============
CREATE TABLE IF NOT EXISTS public.contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  contact_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  display_name TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, contact_user_id),
  CHECK (user_id != contact_user_id)
);

-- ============ RUOMS ============
CREATE TABLE IF NOT EXISTS public.ruoms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT DEFAULT '',
  message TEXT DEFAULT '',
  user_logo_url TEXT,
  ruom_password TEXT,
  ask_for_name BOOLEAN DEFAULT false,
  download_content_allowed BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ruoms_owner_id ON public.ruoms(owner_id);
CREATE INDEX IF NOT EXISTS ruoms_slug ON public.ruoms(slug);

-- ============ RUOM SPACES ============
CREATE TABLE IF NOT EXISTS public.ruom_spaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ruom_id UUID NOT NULL REFERENCES public.ruoms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  border_color TEXT DEFAULT '#000000',
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============ RUOM FILES (Metadaten, Dateien später in Cloudflare) ============
CREATE TABLE IF NOT EXISTS public.ruom_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ruom_id UUID NOT NULL REFERENCES public.ruoms(id) ON DELETE CASCADE,
  space_id UUID REFERENCES public.ruom_spaces(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_type TEXT,
  file_size BIGINT DEFAULT 0,
  storage_path TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============ INBOX (Ruoms die an User gesendet wurden) ============
CREATE TABLE IF NOT EXISTS public.inbox_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ruom_id UUID NOT NULL REFERENCES public.ruoms(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(ruom_id, recipient_id)
);

CREATE INDEX IF NOT EXISTS inbox_items_recipient ON public.inbox_items(recipient_id);

-- ============ FAVORITES ============
CREATE TABLE IF NOT EXISTS public.favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ruom_id UUID NOT NULL REFERENCES public.ruoms(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, ruom_id)
);

CREATE INDEX IF NOT EXISTS favorites_user_id ON public.favorites(user_id);

-- ============ MASTERY PROGRESS ============
CREATE TABLE IF NOT EXISTS public.mastery_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  challenge_id TEXT NOT NULL,
  completed_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, challenge_id)
);

-- ============ USER STORAGE (für Mastery-Belohnungen) ============
CREATE TABLE IF NOT EXISTS public.user_storage (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  used_bytes BIGINT DEFAULT 0,
  earned_bytes BIGINT DEFAULT 2684354560,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============ ROW LEVEL SECURITY ============

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ruoms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ruom_spaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ruom_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inbox_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mastery_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_storage ENABLE ROW LEVEL SECURITY;

-- Profiles: Lesen für alle (öffentliche Profile), Schreiben nur eigenes
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Username availability check: öffentliche Funktion
CREATE OR REPLACE FUNCTION public.is_username_available(check_username TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE lower(username) = lower(trim(check_username))
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

GRANT EXECUTE ON FUNCTION public.is_username_available(TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.is_username_available(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_ruom_slug() TO authenticated;

-- User Settings
DROP POLICY IF EXISTS "Users can manage own settings" ON public.user_settings;
CREATE POLICY "Users can manage own settings" ON public.user_settings
  FOR ALL USING (auth.uid() = user_id);

-- Contacts
DROP POLICY IF EXISTS "Users can manage own contacts" ON public.contacts;
CREATE POLICY "Users can manage own contacts" ON public.contacts
  FOR ALL USING (auth.uid() = user_id);

-- Ruoms: Owner kann alles, andere können per slug lesen (für Preview)
DROP POLICY IF EXISTS "Users can manage own ruoms" ON public.ruoms;
CREATE POLICY "Users can manage own ruoms" ON public.ruoms
  FOR ALL USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Ruoms viewable by slug for sharing" ON public.ruoms;
CREATE POLICY "Ruoms viewable by slug for sharing" ON public.ruoms
  FOR SELECT USING (true);

-- Ruom Spaces
DROP POLICY IF EXISTS "Users can manage spaces of own ruoms" ON public.ruom_spaces;
CREATE POLICY "Users can manage spaces of own ruoms" ON public.ruom_spaces
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.ruoms r WHERE r.id = ruom_spaces.ruom_id AND r.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "Spaces viewable for shared ruoms" ON public.ruom_spaces;
CREATE POLICY "Spaces viewable for shared ruoms" ON public.ruom_spaces
  FOR SELECT USING (true);

-- Ruom Files
DROP POLICY IF EXISTS "Users can manage files of own ruoms" ON public.ruom_files;
CREATE POLICY "Users can manage files of own ruoms" ON public.ruom_files
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.ruoms r WHERE r.id = ruom_files.ruom_id AND r.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "Files viewable for shared ruoms" ON public.ruom_files;
CREATE POLICY "Files viewable for shared ruoms" ON public.ruom_files
  FOR SELECT USING (true);

-- Inbox
DROP POLICY IF EXISTS "Users can view own inbox" ON public.inbox_items;
CREATE POLICY "Users can view own inbox" ON public.inbox_items
  FOR SELECT USING (auth.uid() = recipient_id);

DROP POLICY IF EXISTS "Users can create inbox items (send to others)" ON public.inbox_items;
CREATE POLICY "Users can create inbox items (send to others)" ON public.inbox_items
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (SELECT 1 FROM public.ruoms r WHERE r.id = ruom_id AND r.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can update own inbox (mark read)" ON public.inbox_items;
CREATE POLICY "Users can update own inbox (mark read)" ON public.inbox_items
  FOR UPDATE USING (auth.uid() = recipient_id);

-- Favorites
DROP POLICY IF EXISTS "Users can manage own favorites" ON public.favorites;
CREATE POLICY "Users can manage own favorites" ON public.favorites
  FOR ALL USING (auth.uid() = user_id);

-- Mastery Progress
DROP POLICY IF EXISTS "Users can manage own mastery" ON public.mastery_progress;
CREATE POLICY "Users can manage own mastery" ON public.mastery_progress
  FOR ALL USING (auth.uid() = user_id);

-- User Storage
DROP POLICY IF EXISTS "Users can view own storage" ON public.user_storage;
CREATE POLICY "Users can view own storage" ON public.user_storage
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own storage" ON public.user_storage;
CREATE POLICY "Users can update own storage" ON public.user_storage
  FOR UPDATE USING (auth.uid() = user_id);

-- ============ HELPER: Slug generieren ============
CREATE OR REPLACE FUNCTION public.generate_ruom_slug()
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'abcdefghijklmnopqrstuvwxyz0123456789';
  result TEXT := '';
  i INT;
BEGIN
  FOR i IN 1..12 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  IF EXISTS (SELECT 1 FROM public.ruoms WHERE slug = result) THEN
    RETURN public.generate_ruom_slug();
  END IF;
  RETURN result;
END;
$$ LANGUAGE plpgsql SET search_path = '';

-- ============ Default settings bei Profil-Erstellung ============
CREATE OR REPLACE FUNCTION public.handle_new_profile()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_settings (user_id) VALUES (NEW.id);
  INSERT INTO public.user_storage (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

DROP TRIGGER IF EXISTS on_profile_created ON public.profiles;
CREATE TRIGGER on_profile_created
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_profile();
