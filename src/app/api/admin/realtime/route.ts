import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb } from "@/lib/local-db";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const auth = await requireApiRole(["admin"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const nowMs = Date.now();
  const fiveMinutesIso = new Date(nowMs - 5 * 60000).toISOString();
  const todayStartIso = new Date(new Date().setUTCHours(0, 0, 0, 0)).toISOString();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const sessions = db
      .prepare(
        `SELECT s.user_id, s.last_seen_at, s.current_page, p.full_name, p.role
         FROM user_sessions s
         LEFT JOIN profiles p ON p.id = s.user_id
         WHERE s.last_seen_at >= ?
         ORDER BY s.last_seen_at DESC LIMIT 30`
      )
      .all(fiveMinutesIso) as Array<Record<string, unknown>>;

    const recentEvents = db
      .prepare(
        `SELECT a.id, a.user_id, a.activity_type, a.title, a.points_earned, a.created_at, p.full_name
         FROM user_activity a
         LEFT JOIN profiles p ON p.id = a.user_id
         ORDER BY a.created_at DESC LIMIT 15`
      )
      .all() as Array<Record<string, unknown>>;

    const todayReg = (
      db.prepare("SELECT COUNT(*) as cnt FROM profiles WHERE created_at >= ?").get(todayStartIso) as {
        cnt: number;
      }
    ).cnt;
    const downloadsToday = (
      db.prepare("SELECT COUNT(*) as cnt FROM downloads WHERE downloaded_at >= ?").get(todayStartIso) as {
        cnt: number;
      }
    ).cnt;

    return NextResponse.json({
      mode: "local",
      onlineNow: sessions.length,
      todayRegistrations: todayReg,
      downloadsToday,
      onlineUsers: sessions.map((s) => ({
        userId: String(s.user_id),
        fullName: String(s.full_name || "Student"),
        role: String(s.role || "student"),
        currentPage: String(s.current_page || "/dashboard"),
        lastSeenAt: String(s.last_seen_at),
      })),
      recentEvents: recentEvents.map((e) => ({
        id: String(e.id),
        userId: String(e.user_id),
        userName: String(e.full_name || "Student"),
        activityType: String(e.activity_type),
        title: String(e.title),
        createdAt: String(e.created_at),
      })),
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const [sessionsRes, eventsRes, todayRegRes, downloadsTodayRes] = await Promise.all([
    supabase
      .from("user_sessions")
      .select("user_id, last_seen_at, current_page, profile:profiles(full_name, role)")
      .gte("last_seen_at", fiveMinutesIso)
      .order("last_seen_at", { ascending: false })
      .limit(30),
    supabase
      .from("user_activity")
      .select("id, user_id, activity_type, title, created_at, profile:profiles(full_name)")
      .order("created_at", { ascending: false })
      .limit(15),
    supabase
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .gte("created_at", todayStartIso),
    supabase
      .from("downloads")
      .select("*", { count: "exact", head: true })
      .gte("downloaded_at", todayStartIso),
  ]);

  return NextResponse.json({
    mode: "supabase",
    onlineNow: sessionsRes.data?.length ?? 0,
    todayRegistrations: todayRegRes.count ?? 0,
    downloadsToday: downloadsTodayRes.count ?? 0,
    onlineUsers: (sessionsRes.data ?? []).map((s) => {
      const prof = Array.isArray(s.profile) ? s.profile[0] : s.profile;
      return {
        userId: s.user_id,
        fullName: prof?.full_name || "Student",
        role: prof?.role || "student",
        currentPage: s.current_page || "/dashboard",
        lastSeenAt: s.last_seen_at,
      };
    }),
    recentEvents: (eventsRes.data ?? []).map((e) => {
      const prof = Array.isArray(e.profile) ? e.profile[0] : e.profile;
      return {
        id: e.id,
        userId: e.user_id,
        userName: prof?.full_name || "Student",
        activityType: e.activity_type,
        title: e.title,
        createdAt: e.created_at,
      };
    }),
  });
}
