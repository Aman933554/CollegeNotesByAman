import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiAuth } from "@/lib/auth";
import { profileUpdateSchema } from "@/lib/validations";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb, hydrateLocalProfile } from "@/lib/local-db";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.profile || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const userId = auth.ctx.userId;

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const dlCount = db
      .prepare("SELECT COUNT(*) as cnt FROM downloads WHERE user_id = ?")
      .get(userId) as { cnt: number };
    const bmCount = db
      .prepare("SELECT COUNT(*) as cnt FROM bookmarks WHERE user_id = ?")
      .get(userId) as { cnt: number };
    const streak = db.prepare("SELECT * FROM user_streaks WHERE user_id = ?").get(userId);
    const achievements = db
      .prepare("SELECT * FROM user_achievements WHERE user_id = ? ORDER BY awarded_at DESC")
      .all(userId);
    const interests = db
      .prepare("SELECT interest FROM user_interests WHERE user_id = ?")
      .all(userId) as Array<{ interest: string }>;
    const activity = db
      .prepare("SELECT * FROM user_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 15")
      .all(userId);

    return NextResponse.json({
      profile: auth.ctx.profile,
      stats: {
        totalDownloads: Number(dlCount?.cnt ?? 0),
        totalBookmarks: Number(bmCount?.cnt ?? 0),
      },
      streak: streak ?? null,
      achievements,
      interests: interests.map((i) => i.interest),
      activity,
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ profile: auth.ctx.profile });
  }

  const [
    downloadsCountRes,
    bookmarksCountRes,
    streakRes,
    achievementsRes,
    interestsRes,
    activityRes,
  ] = await Promise.all([
    supabase
      .from("downloads")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId),
    supabase
      .from("bookmarks")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId),
    supabase.from("user_streaks").select("*").eq("user_id", userId).maybeSingle(),
    supabase
      .from("user_achievements")
      .select("*")
      .eq("user_id", userId)
      .order("awarded_at", { ascending: false }),
    supabase.from("user_interests").select("interest").eq("user_id", userId),
    supabase
      .from("user_activity")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(15),
  ]);

  return NextResponse.json({
    profile: auth.ctx.profile,
    stats: {
      totalDownloads: downloadsCountRes.count ?? 0,
      totalBookmarks: bookmarksCountRes.count ?? 0,
    },
    streak: streakRes.data ?? null,
    achievements: achievementsRes.data ?? [],
    interests: (interestsRes.data ?? []).map((i) => i.interest),
    activity: activityRes.data ?? [],
  });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid profile fields", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const d = parsed.data;
    db.prepare(
      `UPDATE profiles SET
        full_name = ?, college_name = ?, university = ?, state = ?, avatar_url = ?,
        branch_id = ?, academic_year_id = ?, semester_id = ?, enrollment_number = ?,
        bio = ?, weekly_goal_target = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      d.full_name,
      d.college_name ?? null,
      d.university ?? "AKTU",
      d.state ?? null,
      d.avatar_url || null,
      d.branch_id ?? null,
      d.academic_year_id ?? null,
      d.semester_id ?? null,
      d.enrollment_number ?? null,
      d.bio ?? null,
      d.weekly_goal_target ?? 5,
      new Date().toISOString(),
      auth.ctx.userId
    );
    const updated = db
      .prepare("SELECT * FROM profiles WHERE id = ?")
      .get(auth.ctx.userId) as Record<string, unknown>;
    return NextResponse.json({ profile: hydrateLocalProfile(updated) });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const payload = {
    ...parsed.data,
    avatar_url: parsed.data.avatar_url || null,
  };

  const { data, error } = await supabase
    .from("profiles")
    .update(payload)
    .eq("id", auth.ctx.userId)
    .select("*, branch:branches(*), academic_year:academic_years(*), semester:semesters(*)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ profile: data });
}
