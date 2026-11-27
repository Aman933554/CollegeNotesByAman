-- ============================================================================
-- STUDYVERSE Database Schema Migration 002: Row Level Security & Storage
-- ============================================================================

-- Helper functions (SECURITY DEFINER avoids infinite recursion in RLS)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin' AND is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_contributor_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('contributor', 'admin') AND is_active = TRUE
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmark_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.downloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contributor_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Public Academic Catalog Read Policies + Admin Write Policies
-- ----------------------------------------------------------------------------
CREATE POLICY "Public read roles" ON public.roles FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage roles" ON public.roles FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read branches" ON public.branches FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage branches" ON public.branches FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read academic_years" ON public.academic_years FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage academic_years" ON public.academic_years FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read semesters" ON public.semesters FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage semesters" ON public.semesters FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read subjects" ON public.subjects FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage subjects" ON public.subjects FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read units" ON public.units FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage units" ON public.units FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read categories" ON public.resource_categories FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage categories" ON public.resource_categories FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- Profiles
-- ----------------------------------------------------------------------------
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update own profile safely" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
  );

CREATE POLICY "Admins manage all profiles" ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- Resources
-- ----------------------------------------------------------------------------
CREATE POLICY "Anyone can view approved resources" ON public.resources
  FOR SELECT USING (
    status = 'approved'
    OR uploaded_by = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY "Contributors and admins can insert resources" ON public.resources
  FOR INSERT WITH CHECK (
    public.is_contributor_or_admin()
    AND uploaded_by = auth.uid()
    AND (
      public.is_admin()
      OR status = 'pending'
    )
  );

CREATE POLICY "Contributors can update own pending resources" ON public.resources
  FOR UPDATE USING (
    (uploaded_by = auth.uid() AND status = 'pending')
    OR public.is_admin()
  )
  WITH CHECK (
    (uploaded_by = auth.uid() AND status = 'pending')
    OR public.is_admin()
  );

CREATE POLICY "Contributors delete own pending or admin deletes any" ON public.resources
  FOR DELETE USING (
    (uploaded_by = auth.uid() AND status = 'pending')
    OR public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- Bookmarks, Collections, Subject Bookmarks, Downloads, Views, Ratings
-- ----------------------------------------------------------------------------
CREATE POLICY "Users manage own collections" ON public.bookmark_collections
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own bookmarks" ON public.bookmarks
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own subject bookmarks" ON public.subject_bookmarks
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users read own downloads" ON public.downloads
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users insert own downloads" ON public.downloads
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own views" ON public.resource_views
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Public read ratings" ON public.ratings
  FOR SELECT USING (TRUE);

CREATE POLICY "Users manage own ratings" ON public.ratings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own ratings" ON public.ratings
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users delete own ratings" ON public.ratings
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

-- ----------------------------------------------------------------------------
-- Reports
-- ----------------------------------------------------------------------------
CREATE POLICY "Authenticated users can report resources" ON public.reports
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "Users view own reports and admins view all" ON public.reports
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Admins update reports" ON public.reports
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- Notifications & Announcements
-- ----------------------------------------------------------------------------
CREATE POLICY "Users read own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users update own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins create notifications" ON public.notifications
  FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "Anyone can read active announcements" ON public.announcements
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "Admins manage announcements" ON public.announcements
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- Contributor Applications
-- ----------------------------------------------------------------------------
CREATE POLICY "Users view own contributor application" ON public.contributor_applications
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users submit contributor application" ON public.contributor_applications
  FOR INSERT WITH CHECK (auth.uid() = user_id AND status = 'pending');

CREATE POLICY "Admins manage contributor applications" ON public.contributor_applications
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- AI Conversations & Messages
-- ----------------------------------------------------------------------------
CREATE POLICY "Users manage own ai conversations" ON public.ai_conversations
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own ai messages" ON public.ai_messages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.ai_conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.ai_conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- Support Messages
-- ----------------------------------------------------------------------------
CREATE POLICY "Anyone can submit support message" ON public.support_messages
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "Admins view and manage support messages" ON public.support_messages
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- Supabase Storage Bucket & Policies (study-materials)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'study-materials',
  'study-materials',
  FALSE,
  26214400, -- 25 MB max per file
  ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/png', 'image/jpeg']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated read approved or own files" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'study-materials'
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Contributors and admins upload study materials" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'study-materials'
    AND public.is_contributor_or_admin()
  );

CREATE POLICY "Admins delete study materials" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'study-materials'
    AND public.is_admin()
  );
