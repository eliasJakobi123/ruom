-- Ruom Analytics, Comments (Chat), Notifications

-- ============ RUOM VIEWS (Analytics) ============
CREATE TABLE IF NOT EXISTS public.ruom_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ruom_id UUID NOT NULL REFERENCES public.ruoms(id) ON DELETE CASCADE,
  viewer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  space_id UUID REFERENCES public.ruom_spaces(id) ON DELETE SET NULL,
  file_id UUID REFERENCES public.ruom_files(id) ON DELETE SET NULL,
  viewed_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ruom_views_ruom ON public.ruom_views(ruom_id);
CREATE INDEX IF NOT EXISTS ruom_views_viewed_at ON public.ruom_views(viewed_at);

-- ============ RUOM COMMENTS (Chat) ============
CREATE TABLE IF NOT EXISTS public.ruom_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ruom_id UUID NOT NULL REFERENCES public.ruoms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.ruom_comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- metadata: { mentions: [user_id], file_refs: [ruom_file_id] }
CREATE INDEX IF NOT EXISTS ruom_comments_ruom ON public.ruom_comments(ruom_id);
CREATE INDEX IF NOT EXISTS ruom_comments_parent ON public.ruom_comments(parent_id);

-- ============ NOTIFICATIONS ============
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  ruom_id UUID REFERENCES public.ruoms(id) ON DELETE CASCADE,
  comment_id UUID REFERENCES public.ruom_comments(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  payload JSONB DEFAULT '{}',
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_user ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS notifications_read ON public.notifications(user_id, read_at);

-- ============ USER SETTINGS: add notification_chat ============
ALTER TABLE public.user_settings
  ADD COLUMN IF NOT EXISTS notification_chat BOOLEAN DEFAULT true;

-- ============ RLS ============
ALTER TABLE public.ruom_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ruom_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Ruom views: anyone can insert (track views), owner can select
DROP POLICY IF EXISTS "Anyone can insert ruom views" ON public.ruom_views;
CREATE POLICY "Anyone can insert ruom views" ON public.ruom_views
  FOR INSERT WITH CHECK (true);

GRANT INSERT ON public.ruom_views TO anon;
GRANT INSERT ON public.ruom_views TO authenticated;

DROP POLICY IF EXISTS "Ruom owner can view analytics" ON public.ruom_views;
CREATE POLICY "Ruom owner can view analytics" ON public.ruom_views
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.ruoms r WHERE r.id = ruom_views.ruom_id AND r.owner_id = auth.uid())
  );

-- Ruom comments: authenticated users can insert/select for ruoms they can access
DROP POLICY IF EXISTS "Users can view ruom comments" ON public.ruom_comments;
CREATE POLICY "Users can view ruom comments" ON public.ruom_comments
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.ruoms r WHERE r.id = ruom_comments.ruom_id)
  );

DROP POLICY IF EXISTS "Authenticated can insert comments" ON public.ruom_comments;
CREATE POLICY "Authenticated can insert comments" ON public.ruom_comments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own comments" ON public.ruom_comments;
CREATE POLICY "Users can delete own comments" ON public.ruom_comments
  FOR DELETE USING (auth.uid() = user_id);

-- Notifications: user can manage own
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can insert notifications" ON public.notifications;
CREATE POLICY "System can insert notifications" ON public.notifications
  FOR INSERT WITH CHECK (true);
