-- ============================================================================
-- STUDYVERSE Migration 006: Auth Provider Tracking, Online Presence & Realtime
-- ============================================================================

-- 1. Extend profiles with auth provider, email verification, and last_login_at
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS auth_provider TEXT NOT NULL DEFAULT 'email',
  ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_profiles_auth_provider ON public.profiles(auth_provider);
CREATE INDEX IF NOT EXISTS idx_profiles_last_login ON public.profiles(last_login_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_last_active ON public.profiles(last_active_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles(created_at DESC);

-- Backfill auth provider & verification status from auth.users safely
UPDATE public.profiles p
SET
  auth_provider = COALESCE(NULLIF(u.raw_app_meta_data->>'provider', ''), 'email'),
  email_verified = (u.email_confirmed_at IS NOT NULL),
  last_login_at = COALESCE(u.last_sign_in_at, p.last_login_at, p.created_at)
FROM auth.users u
WHERE p.id = u.id;

-- 2. user_sessions table for accurate heartbeat-based online presence
CREATE TABLE IF NOT EXISTS public.user_sessions (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  current_page TEXT DEFAULT '/dashboard',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_last_seen ON public.user_sessions(last_seen_at DESC);

ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own session heartbeat" ON public.user_sessions;
CREATE POLICY "Users manage own session heartbeat"
  ON public.user_sessions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins read all session heartbeats" ON public.user_sessions;
CREATE POLICY "Admins read all session heartbeats"
  ON public.user_sessions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Ensure admins can inspect all user_activity rows while students see only their own
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own activity" ON public.user_activity;
CREATE POLICY "Users read own activity"
  ON public.user_activity FOR SELECT
  USING (
    auth.uid() = user_id OR EXISTS (
      SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Users insert own activity" ON public.user_activity;
CREATE POLICY "Users insert own activity"
  ON public.user_activity FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Expand user_activity activity_type CHECK constraint to support all tracked events
ALTER TABLE public.user_activity DROP CONSTRAINT IF EXISTS user_activity_activity_type_check;
ALTER TABLE public.user_activity
  ADD CONSTRAINT user_activity_activity_type_check CHECK (
    activity_type IN (
      'register', 'login', 'logout', 'onboarding',
      'view_note', 'view_resource', 'pyq_access', 'download_resource',
      'bookmark', 'bookmark_resource', 'ai_chat',
      'community_post', 'community_comment', 'daily_quiz',
      'weekly_challenge', 'referral_invite', 'profile_update'
    )
  );

-- 3. Update handle_new_user trigger to store auth_provider, email_verified, referrals, streak & initial activity
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  default_role_id UUID;
  meta JSONB;
  provider_val TEXT;
  new_ref_code TEXT;
  ref_input TEXT;
  referrer_uuid UUID;
  new_referral_id UUID;
BEGIN
  SELECT id INTO default_role_id FROM public.roles WHERE name = 'student' LIMIT 1;
  meta := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  provider_val := COALESCE(NULLIF(NEW.raw_app_meta_data->>'provider', ''), 'email');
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
    terms_accepted_at,
    auth_provider,
    email_verified,
    last_login_at,
    last_active_at
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(meta->>'full_name', meta->>'name', split_part(COALESCE(NEW.email, 'student'), '@', 1)),
    COALESCE(meta->>'avatar_url', meta->>'picture'),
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
    CASE WHEN (meta->>'terms_accepted') = 'true' THEN NOW() ELSE NULL END,
    provider_val,
    (NEW.email_confirmed_at IS NOT NULL),
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    auth_provider = EXCLUDED.auth_provider,
    email_verified = EXCLUDED.email_verified,
    last_login_at = NOW(),
    last_active_at = NOW();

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

  INSERT INTO public.user_activity (user_id, activity_type, title, points_earned)
  VALUES (NEW.id, 'register', 'Registered via ' || provider_val, 10)
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

-- 4. Enable Supabase Realtime publication for live Admin analytics
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.user_activity;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.downloads;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.user_sessions;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;
