import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb, hydrateLocalProfile } from "@/lib/local-db";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ userId: string }> }
) {
  const auth = await requireApiRole(["admin"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { userId } = await context.params;
  const fiveMinutesIso = new Date(Date.now() - 5 * 60000).toISOString();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const row = db
      .prepare("SELECT * FROM profiles WHERE id = ?")
      .get(userId) as Record<string, unknown> | undefined;
    if (!row) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const profile = hydrateLocalProfile(row);
    const activities = db
      .prepare("SELECT id, activity_type, title, points_earned, created_at FROM user_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 60")
      .all(userId);
    const dlCount = (
      db.prepare("SELECT COUNT(*) as cnt FROM downloads WHERE user_id = ?").get(userId) as {
        cnt: number;
      }
    ).cnt;
    const bmCount = (
      db.prepare("SELECT COUNT(*) as cnt FROM bookmarks WHERE user_id = ?").get(userId) as {
        cnt: number;
      }
    ).cnt;
    const streak = db.prepare("SELECT current_streak, longest_streak, weekly_completed_count FROM user_streaks WHERE user_id = ?").get(userId);
    const session = db
      .prepare("SELECT last_seen_at, current_page FROM user_sessions WHERE user_id = ?")
      .get(userId) as { last_seen_at?: string; current_page?: string } | undefined;

    return NextResponse.json({
      profile,
      stats: {
        downloads: dlCount,
        bookmarks: bmCount,
        isOnline: Boolean(session?.last_seen_at && session.last_seen_at >= fiveMinutesIso),
        currentPage: session?.current_page || null,
        lastSeenAt: session?.last_seen_at || null,
      },
      streak: streak ? { ...streak } : null,
      activities: activities.map((a) => ({ ...(a as Record<string, unknown>) })),
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const [profRes, actRes, dlRes, bmRes, streakRes, sessRes] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "*, branch:branches(id,code,short_name), academic_year:academic_years(id,year_number,name), semester:semesters(id,semester_number,name)"
      )
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("user_activity")
      .select("id, activity_type, title, points_earned, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(60),
    supabase.from("downloads").select("*", { count: "exact", head: true }).eq("user_id", userId),
    supabase.from("bookmarks").select("*", { count: "exact", head: true }).eq("user_id", userId),
    supabase
      .from("user_streaks")
      .select("current_streak, longest_streak, weekly_completed_count")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("user_sessions")
      .select("last_seen_at, current_page")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  if (!profRes.data) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({
    profile: profRes.data,
    stats: {
      downloads: dlRes.count ?? 0,
      bookmarks: bmRes.count ?? 0,
      isOnline: Boolean(
        sessRes.data?.last_seen_at && sessRes.data.last_seen_at >= fiveMinutesIso
      ),
      currentPage: sessRes.data?.current_page || null,
      lastSeenAt: sessRes.data?.last_seen_at || null,
    },
    streak: streakRes.data ?? null,
    activities: actRes.data ?? [],
  });
}
