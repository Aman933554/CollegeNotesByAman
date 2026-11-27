import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiRole } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb } from "@/lib/local-db";
import {
  buildAdminOverviewPayload,
  resolveDateWindow,
  type RawActivityRow,
  type RawDownloadRow,
  type RawProfileRow,
  type RawResourceRow,
  type RawSessionRow,
} from "@/lib/admin-analytics-builder";

export async function GET(request: Request) {
  const auth = await requireApiRole(["admin"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const { range, startMs, endMs, days } = resolveDateWindow(
    searchParams.get("range"),
    searchParams.get("from"),
    searchParams.get("to")
  );

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const profiles = db
      .prepare(
        "SELECT id, role, branch_id, academic_year_id, semester_id, auth_provider, is_active, last_active_at, last_login_at, created_at FROM profiles"
      )
      .all() as unknown as RawProfileRow[];
    const resources = db
      .prepare(
        "SELECT id, title, resource_type, category_id, subject_id, academic_year_id, download_count, view_count, status, created_at FROM resources"
      )
      .all() as unknown as RawResourceRow[];
    const downloads = db
      .prepare("SELECT resource_id, user_id, downloaded_at FROM downloads")
      .all() as unknown as RawDownloadRow[];
    const activities = db
      .prepare("SELECT user_id, activity_type, created_at FROM user_activity ORDER BY created_at DESC LIMIT 2000")
      .all() as unknown as RawActivityRow[];
    const sessions = db
      .prepare("SELECT user_id, last_seen_at FROM user_sessions")
      .all() as unknown as RawSessionRow[];

    const pendingApps = (
      db
        .prepare("SELECT COUNT(*) as cnt FROM contributor_applications WHERE status = 'pending'")
        .get() as { cnt: number }
    ).cnt;
    const openReports = (
      db.prepare("SELECT COUNT(*) as cnt FROM reports WHERE status = 'open'").get() as {
        cnt: number;
      }
    ).cnt;

    const payload = buildAdminOverviewPayload({
      profiles,
      resources,
      downloads,
      activities,
      sessions,
      pendingApprovals: resources.filter((r) => r.status === "pending").length,
      openReports,
      pendingApplications: pendingApps,
      range,
      startMs,
      endMs,
      days,
    });

    return NextResponse.json({ ...payload, mode: "local" });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const [
    profilesRes,
    resourcesRes,
    downloadsRes,
    activitiesRes,
    sessionsRes,
    openReportsRes,
    pendingAppsRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, role, branch_id, academic_year_id, semester_id, auth_provider, is_active, last_active_at, last_login_at, created_at"
      )
      .limit(5000),
    supabase
      .from("resources")
      .select(
        "id, title, resource_type, category_id, subject_id, academic_year_id, download_count, view_count, status, created_at"
      )
      .limit(2000),
    supabase.from("downloads").select("resource_id, user_id, downloaded_at").limit(5000),
    supabase
      .from("user_activity")
      .select("user_id, activity_type, created_at")
      .order("created_at", { ascending: false })
      .limit(2000),
    supabase.from("user_sessions").select("user_id, last_seen_at").limit(1000),
    supabase.from("reports").select("*", { count: "exact", head: true }).eq("status", "open"),
    supabase
      .from("contributor_applications")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
  ]);

  const resources = (resourcesRes.data ?? []) as RawResourceRow[];
  const payload = buildAdminOverviewPayload({
    profiles: (profilesRes.data ?? []) as RawProfileRow[],
    resources,
    downloads: (downloadsRes.data ?? []) as RawDownloadRow[],
    activities: (activitiesRes.data ?? []) as RawActivityRow[],
    sessions: (sessionsRes.data ?? []) as RawSessionRow[],
    pendingApprovals: resources.filter((r) => r.status === "pending").length,
    openReports: openReportsRes.count ?? 0,
    pendingApplications: pendingAppsRes.count ?? 0,
    range,
    startMs,
    endMs,
    days,
  });

  return NextResponse.json({ ...payload, mode: "supabase" });
}
