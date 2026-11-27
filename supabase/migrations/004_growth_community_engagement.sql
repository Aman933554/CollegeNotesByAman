-- ============================================================================
-- STUDYVERSE Migration 004: Growth, Referrals, Community, Streaks & Engagement
-- ============================================================================

-- 1. Extend profiles with onboarding, location, referral code, and points
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS referral_code TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS referred_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS points INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS weekly_goal_target INT NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_profiles_referral_code ON public.profiles(referral_code);
CREATE INDEX IF NOT EXISTS idx_profiles_points ON public.profiles(points DESC);

-- Helper to generate deterministic/unique 8-char referral codes
CREATE OR REPLACE FUNCTION public.generate_referral_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  candidate TEXT;
BEGIN
  LOOP
    candidate := 'SV-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', '') FROM 1 FOR 6));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE referral_code = candidate);
  END LOOP;
  RETURN candidate;
END;
$$;

-- Backfill referral codes for any existing profiles
UPDATE public.profiles
SET referral_code = public.generate_referral_code()
WHERE referral_code IS NULL;

-- 2. user_roles (explicit role mapping table alongside roles)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID REFERENCES public.roles(id) ON DELETE SET NULL,
  role_name TEXT NOT NULL CHECK (role_name IN ('student', 'contributor', 'admin')),
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role_name)
);

-- 3. user_interests
CREATE TABLE IF NOT EXISTS public.user_interests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  interest TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, interest)
);

CREATE INDEX IF NOT EXISTS idx_user_interests_user ON public.user_interests(user_id);

-- 4. referrals & referral_rewards
CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  referred_user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  referral_code_used TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'verified')),
  points_awarded INT NOT NULL DEFAULT 50,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON public.referrals(referrer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.referral_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  referral_id UUID REFERENCES public.referrals(id) ON DELETE SET NULL,
  points INT NOT NULL,
  reward_type TEXT NOT NULL DEFAULT 'referral_signup',
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_referral_rewards_user ON public.referral_rewards(user_id, created_at DESC);

-- 5. user_achievements
CREATE TABLE IF NOT EXISTS public.user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_slug TEXT NOT NULL,
  badge_name TEXT NOT NULL,
  badge_description TEXT,
  icon TEXT DEFAULT 'Award',
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, badge_slug)
);

CREATE INDEX IF NOT EXISTS idx_user_achievements_user ON public.user_achievements(user_id);

-- 6. user_streaks
CREATE TABLE IF NOT EXISTS public.user_streaks (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  current_streak INT NOT NULL DEFAULT 0,
  longest_streak INT NOT NULL DEFAULT 0,
  last_activity_date DATE,
  weekly_completed_count INT NOT NULL DEFAULT 0,
  week_start_date DATE DEFAULT DATE_TRUNC('week', NOW())::date,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. user_activity
CREATE TABLE IF NOT EXISTS public.user_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL CHECK (
    activity_type IN (
      'login',
      'onboarding',
      'view_resource',
      'download_resource',
      'bookmark_resource',
      'community_post',
      'community_comment',
      'daily_quiz',
      'weekly_challenge',
      'referral_invite'
    )
  ),
  title TEXT NOT NULL,
  points_earned INT NOT NULL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_activity_user ON public.user_activity(user_id, created_at DESC);

-- 8. Daily Quiz & Weekly Challenges attempts
CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  challenge_type TEXT NOT NULL CHECK (challenge_type IN ('daily_quiz', 'weekly_challenge')),
  challenge_key TEXT NOT NULL,
  subject_code TEXT,
  score INT NOT NULL,
  total_questions INT NOT NULL,
  points_awarded INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, challenge_type, challenge_key)
);

-- 9. Community Groups, Posts, Comments, Likes
CREATE TABLE IF NOT EXISTS public.community_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
  semester_id UUID REFERENCES public.semesters(id) ON DELETE SET NULL,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  group_type TEXT NOT NULL DEFAULT 'general' CHECK (group_type IN ('general', 'branch', 'semester', 'subject')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.community_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  group_id UUID REFERENCES public.community_groups(id) ON DELETE SET NULL,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
  semester_id UUID REFERENCES public.semesters(id) ON DELETE SET NULL,
  post_type TEXT NOT NULL DEFAULT 'question' CHECK (post_type IN ('question', 'discussion', 'resource_share')),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  shared_resource_id UUID REFERENCES public.resources(id) ON DELETE SET NULL,
  likes_count INT NOT NULL DEFAULT 0,
  comments_count INT NOT NULL DEFAULT 0,
  is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_community_posts_created ON public.community_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_posts_group ON public.community_posts(group_id);
CREATE INDEX IF NOT EXISTS idx_community_posts_subject ON public.community_posts(subject_id);

CREATE TRIGGER trg_community_posts_updated_at
  BEFORE UPDATE ON public.community_posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.community_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  likes_count INT NOT NULL DEFAULT 0,
  is_accepted_answer BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_community_comments_post ON public.community_comments(post_id, created_at ASC);

CREATE TRIGGER trg_community_comments_updated_at
  BEFORE UPDATE ON public.community_comments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.community_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id UUID REFERENCES public.community_posts(id) ON DELETE CASCADE,
  comment_id UUID REFERENCES public.community_comments(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((post_id IS NOT NULL AND comment_id IS NULL) OR (post_id IS NULL AND comment_id IS NOT NULL)),
  UNIQUE (user_id, post_id),
  UNIQUE (user_id, comment_id)
);

-- Extend reports to also allow reporting community posts/comments
ALTER TABLE public.reports
  ALTER COLUMN resource_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS post_id UUID REFERENCES public.community_posts(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS comment_id UUID REFERENCES public.community_comments(id) ON DELETE CASCADE;

-- Trigger to keep post/comment likes_count and comments_count synced
CREATE OR REPLACE FUNCTION public.sync_community_like_counts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  target_post UUID;
  target_comment UUID;
BEGIN
  target_post := COALESCE(NEW.post_id, OLD.post_id);
  target_comment := COALESCE(NEW.comment_id, OLD.comment_id);

  IF target_post IS NOT NULL THEN
    UPDATE public.community_posts
    SET likes_count = (SELECT COUNT(*) FROM public.community_likes WHERE post_id = target_post)
    WHERE id = target_post;
  END IF;

  IF target_comment IS NOT NULL THEN
    UPDATE public.community_comments
    SET likes_count = (SELECT COUNT(*) FROM public.community_likes WHERE comment_id = target_comment)
    WHERE id = target_comment;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_community_likes ON public.community_likes;
CREATE TRIGGER trg_sync_community_likes
  AFTER INSERT OR DELETE ON public.community_likes
  FOR EACH ROW EXECUTE FUNCTION public.sync_community_like_counts();

CREATE OR REPLACE FUNCTION public.sync_community_comment_counts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  target_post UUID;
BEGIN
  target_post := COALESCE(NEW.post_id, OLD.post_id);
  IF target_post IS NOT NULL THEN
    UPDATE public.community_posts
    SET comments_count = (SELECT COUNT(*) FROM public.community_comments WHERE post_id = target_post)
    WHERE id = target_post;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_community_comments ON public.community_comments;
CREATE TRIGGER trg_sync_community_comments
  AFTER INSERT OR DELETE ON public.community_comments
  FOR EACH ROW EXECUTE FUNCTION public.sync_community_comment_counts();

-- Update handle_new_user() to generate referral_code, handle referral attribution, streak, and Welcome badge
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  default_role_id UUID;
  meta JSONB;
  new_ref_code TEXT;
  ref_input TEXT;
  referrer_uuid UUID;
  new_referral_id UUID;
BEGIN
  SELECT id INTO default_role_id FROM public.roles WHERE name = 'student' LIMIT 1;
  meta := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  new_ref_code := public.generate_referral_code();
  ref_input := UPPER(TRIM(COALESCE(meta->>'referred_by_code', '')));

  IF ref_input <> '' THEN
    SELECT id INTO referrer_uuid FROM public.profiles WHERE referral_code = ref_input LIMIT 1;
  END IF;

  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    avatar_url,
    role_id,
    role,
    college_name,
    university,
    state,
    branch_id,
    academic_year_id,
    semester_id,
    referral_code,
    referred_by,
    points,
    terms_accepted_at
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(meta->>'full_name', meta->>'name', split_part(COALESCE(NEW.email, 'student'), '@', 1)),
    meta->>'avatar_url',
    default_role_id,
    'student',
    NULLIF(meta->>'college_name', ''),
    COALESCE(NULLIF(meta->>'university', ''), 'AKTU'),
    NULLIF(meta->>'state', ''),
    CASE WHEN (meta->>'branch_id') ~* '^[0-9a-f-]{36}$' THEN (meta->>'branch_id')::uuid ELSE NULL END,
    CASE WHEN (meta->>'academic_year_id') ~* '^[0-9a-f-]{36}$' THEN (meta->>'academic_year_id')::uuid ELSE NULL END,
    CASE WHEN (meta->>'semester_id') ~* '^[0-9a-f-]{36}$' THEN (meta->>'semester_id')::uuid ELSE NULL END,
    new_ref_code,
    referrer_uuid,
    CASE WHEN referrer_uuid IS NOT NULL THEN 25 ELSE 10 END,
    CASE WHEN (meta->>'terms_accepted') = 'true' THEN NOW() ELSE NULL END
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role_id, role_name)
  VALUES (NEW.id, default_role_id, 'student')
  ON CONFLICT (user_id, role_name) DO NOTHING;

  INSERT INTO public.user_streaks (user_id, current_streak, longest_streak, last_activity_date)
  VALUES (NEW.id, 1, 1, CURRENT_DATE)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_achievements (user_id, badge_slug, badge_name, badge_description, icon)
  VALUES (NEW.id, 'early-explorer', 'STUDYVERSE Pioneer', 'Joined the STUDYVERSE B.Tech learning ecosystem', 'Sparkles')
  ON CONFLICT (user_id, badge_slug) DO NOTHING;

  IF referrer_uuid IS NOT NULL AND referrer_uuid <> NEW.id THEN
    INSERT INTO public.referrals (referrer_id, referred_user_id, referral_code_used, status, points_awarded)
    VALUES (referrer_uuid, NEW.id, ref_input, 'completed', 50)
    RETURNING id INTO new_referral_id;

    UPDATE public.profiles SET points = points + 50 WHERE id = referrer_uuid;

    INSERT INTO public.referral_rewards (user_id, referral_id, points, reward_type, description)
    VALUES (referrer_uuid, new_referral_id, 50, 'referral_signup', 'Earned 50 StudyVerse Points for inviting a friend');

    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    VALUES (
      referrer_uuid,
      'Referral Reward Earned (+50 pts)!',
      'A friend joined STUDYVERSE using your referral link. You earned 50 StudyVerse Points!',
      'system',
      '/referrals'
    );
  END IF;

  RETURN NEW;
END;
$$;

-- RLS Policies for new tables
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own roles and admins manage" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Admins manage user_roles" ON public.user_roles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Users manage own interests" ON public.user_interests
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users read own referrals and admins read all" ON public.referrals
  FOR SELECT USING (auth.uid() = referrer_id OR auth.uid() = referred_user_id OR public.is_admin());

CREATE POLICY "Users read own referral rewards" ON public.referral_rewards
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Public read achievements" ON public.user_achievements FOR SELECT USING (TRUE);
CREATE POLICY "Users insert own achievements via app" ON public.user_achievements
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own streaks" ON public.user_streaks
  FOR ALL USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users manage own activity" ON public.user_activity
  FOR ALL USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own quiz attempts" ON public.quiz_attempts
  FOR ALL USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Public read community groups" ON public.community_groups FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage community groups" ON public.community_groups
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read community posts" ON public.community_posts FOR SELECT USING (TRUE);
CREATE POLICY "Authenticated create community posts" ON public.community_posts
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owners or admins update community posts" ON public.community_posts
  FOR UPDATE USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Owners or admins delete community posts" ON public.community_posts
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Public read community comments" ON public.community_comments FOR SELECT USING (TRUE);
CREATE POLICY "Authenticated create comments" ON public.community_comments
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owners or admins update comments" ON public.community_comments
  FOR UPDATE USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Owners or admins delete comments" ON public.community_comments
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Public read community likes" ON public.community_likes FOR SELECT USING (TRUE);
CREATE POLICY "Users manage own likes" ON public.community_likes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Public read of basic leaderboard profile info (only non-sensitive fields handled in API, plus policy for authenticated/public leaderboard)
CREATE POLICY "Public read profile summary for community and leaderboard" ON public.profiles
  FOR SELECT USING (TRUE);

-- Seed default Community Groups
INSERT INTO public.community_groups (slug, name, description, group_type) VALUES
  ('general-btech', 'General B.Tech Hub', 'Ask doubts, share exam strategies, and connect across all years.', 'general'),
  ('cse-core', 'B.Tech CSE Community', 'Core Computer Science: DSA, OS, DBMS, COA, Algorithms & Systems.', 'branch'),
  ('cse-aiml', 'CSE (AI & ML) Community', 'Machine Learning, Deep Learning, NLP, Python & Generative AI discussions.', 'branch'),
  ('aktu-exam-prep', 'AKTU Exam & PYQ Prep', 'University exam strategy, 10-mark answer writing & last-minute prep.', 'general')
ON CONFLICT (slug) DO NOTHING;
