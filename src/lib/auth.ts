import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { LOCAL_SESSION_COOKIE, verifyLocalSession } from "@/lib/local-session";
import { getLocalDb, hydrateLocalProfile } from "@/lib/local-db";
import type { Profile } from "@/types/database";

export interface AuthSessionContext {
  configured: boolean;
  mode: "supabase" | "local";
  userId: string | null;
  email: string | null;
  profile: Profile | null;
}

export async function getCurrentUserContext(): Promise<AuthSessionContext> {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    const token = cookieStore.get(LOCAL_SESSION_COOKIE)?.value;
    const session = verifyLocalSession(token);
    if (!session) {
      return { configured: true, mode: "local", userId: null, email: null, profile: null };
    }
    const db = getLocalDb();
    const row = db
      .prepare("SELECT * FROM profiles WHERE id = ?")
      .get(session.userId) as Record<string, unknown> | undefined;
    const profile = hydrateLocalProfile(row);
    return {
      configured: true,
      mode: "local",
      userId: profile?.id ?? null,
      email: profile?.email ?? null,
      profile,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { configured: false, mode: "supabase", userId: null, email: null, profile: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { configured: true, mode: "supabase", userId: null, email: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "*, branch:branches(*), academic_year:academic_years(*), semester:semesters(*)"
    )
    .eq("id", user.id)
    .maybeSingle();

  const resolvedProfile: Profile = (profile as Profile | null) ?? {
    id: user.id,
    email: user.email ?? "",
    full_name:
      (user.user_metadata?.full_name as string) ||
      (user.user_metadata?.name as string) ||
      (user.email ? user.email.split("@")[0] : "Student"),
    avatar_url: (user.user_metadata?.avatar_url as string) || null,
    role: "student",
    college_name: null,
    university: "AKTU",
    state: null,
    branch_id: null,
    academic_year_id: null,
    semester_id: null,
    enrollment_number: null,
    bio: null,
    is_active: true,
    auth_provider: (user.app_metadata?.provider as string) || "email",
    email_verified: Boolean(user.email_confirmed_at),
    last_login_at: user.last_sign_in_at || null,
    last_active_at: new Date().toISOString(),
    created_at: user.created_at,
    updated_at: user.created_at,
  };

  return {
    configured: true,
    mode: "supabase",
    userId: user.id,
    email: user.email ?? null,
    profile: resolvedProfile,
  };
}

export async function requireApiAuth() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return {
      error: "Database unavailable.",
      status: 503 as const,
      ctx: null,
    };
  }
  if (!ctx.userId || !ctx.profile) {
    return {
      error: "Authentication required",
      status: 401 as const,
      ctx: null,
    };
  }
  if (!ctx.profile.is_active) {
    return {
      error: "Account is deactivated",
      status: 403 as const,
      ctx: null,
    };
  }
  return { error: null, status: 200 as const, ctx };
}

export async function requireApiRole(allowedRoles: Array<"student" | "contributor" | "admin">) {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.profile) {
    return auth;
  }
  if (!allowedRoles.includes(auth.ctx.profile.role)) {
    return {
      error: "Forbidden: insufficient permissions",
      status: 403 as const,
      ctx: null,
    };
  }
  return auth;
}
