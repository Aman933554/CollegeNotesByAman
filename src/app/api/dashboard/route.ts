import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { DEFAULT_ACADEMIC_CATALOG } from "@/lib/academic-catalog";
import { getLocalDb, hydrateLocalResource } from "@/lib/local-db";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId || !auth.ctx?.profile) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const userId = auth.ctx.userId;
  const profile = auth.ctx.profile;

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const views = db
      .prepare(
        "SELECT rv.viewed_at, r.* FROM resource_views rv JOIN resources r ON rv.resource_id = r.id WHERE rv.user_id = ? ORDER BY rv.viewed_at DESC LIMIT 6"
      )
      .all(userId) as Array<Record<string, unknown>>;

    const recent = db
      .prepare(
        "SELECT * FROM resources WHERE status = 'approved' ORDER BY created_at DESC LIMIT 6"
      )
      .all() as Array<Record<string, unknown>>;

    const bookmarks = db
      .prepare(
        "SELECT b.created_at as b_created, b.collection_name, r.* FROM bookmarks b JOIN resources r ON b.resource_id = r.id WHERE b.user_id = ? ORDER BY b.created_at DESC LIMIT 6"
      )
      .all(userId) as Array<Record<string, unknown>>;

    const downloads = db
      .prepare(
        "SELECT d.id as dl_id, d.downloaded_at, r.* FROM downloads d JOIN resources r ON d.resource_id = r.id WHERE d.user_id = ? ORDER BY d.downloaded_at DESC LIMIT 6"
      )
      .all(userId) as Array<Record<string, unknown>>;

    const subBookmarks = db
      .prepare("SELECT id, subject_id FROM subject_bookmarks WHERE user_id = ? LIMIT 8")
      .all(userId) as Array<{ id: string; subject_id: string }>;

    const announcements = db
      .prepare("SELECT * FROM announcements WHERE is_active = 1 ORDER BY created_at DESC LIMIT 4")
      .all();

    const recs =
      profile.branch_id && profile.semester_id
        ? (db
            .prepare(
              "SELECT * FROM resources WHERE status = 'approved' AND branch_id = ? AND semester_id = ? ORDER BY download_count DESC LIMIT 6"
            )
            .all(profile.branch_id, profile.semester_id) as Array<Record<string, unknown>>)
        : (db
            .prepare("SELECT * FROM resources WHERE status = 'approved' ORDER BY download_count DESC LIMIT 6")
            .all() as Array<Record<string, unknown>>);

    const finalRecs =
      recs.length > 0
        ? recs
        : (db
            .prepare("SELECT * FROM resources WHERE status = 'approved' ORDER BY download_count DESC LIMIT 6")
            .all() as Array<Record<string, unknown>>);

    const viewedTotal = (
      db
        .prepare("SELECT COUNT(DISTINCT resource_id) as cnt FROM resource_views WHERE user_id = ?")
        .get(userId) as { cnt: number } | undefined
    )?.cnt ?? 0;
    const bookmarksTotal = (
      db
        .prepare("SELECT COUNT(*) as cnt FROM bookmarks WHERE user_id = ?")
        .get(userId) as { cnt: number } | undefined
    )?.cnt ?? 0;
    const downloadsTotal = (
      db
        .prepare("SELECT COUNT(*) as cnt FROM downloads WHERE user_id = ?")
        .get(userId) as { cnt: number } | undefined
    )?.cnt ?? 0;

    return NextResponse.json({
      profile,
      counts: {
        viewed: viewedTotal,
        bookmarks: bookmarksTotal,
        downloads: downloadsTotal,
      },
      recentlyViewed: views.map((v) => ({
        viewed_at: String(v.viewed_at),
        resource: hydrateLocalResource(v, db),
      })),
      recentlyUploaded: recent.map((r) => hydrateLocalResource(r, db)),
      savedResources: bookmarks.map((b) => ({
        created_at: String(b.b_created),
        collection_name: String(b.collection_name),
        resource: hydrateLocalResource(b, db),
      })),
      downloadHistory: downloads.map((d) => ({
        id: String(d.dl_id),
        downloaded_at: String(d.downloaded_at),
        resource: hydrateLocalResource(d, db),
      })),
      bookmarkedSubjects: subBookmarks
        .map((sb) => ({
          id: sb.id,
          subject: DEFAULT_ACADEMIC_CATALOG.subjects.find((s) => s.id === sb.subject_id),
        }))
        .filter((x) => Boolean(x.subject)),
      announcements,
      recommendations: finalRecs.map((r) => hydrateLocalResource(r, db)),
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const resourceSelect = `*,
    category:resource_categories(id,slug,name,group_type),
    branch:branches(id,code,short_name),
    semester:semesters(id,semester_number,name),
    subject:subjects(id,code,name,short_name)`;

  const [
    viewsRes,
    recentNotesRes,
    bookmarksRes,
    downloadsRes,
    subjectBookmarksRes,
    announcementsRes,
    recommendationsRes,
    viewsCountRes,
    bookmarksCountRes,
    downloadsCountRes,
  ] = await Promise.all([
    supabase
      .from("resource_views")
      .select(`viewed_at, resource:resources(${resourceSelect})`)
      .eq("user_id", userId)
      .order("viewed_at", { ascending: false })
      .limit(12),
    supabase
      .from("resources")
      .select(resourceSelect)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(12),
    supabase
      .from("bookmarks")
      .select(`created_at, collection_name, resource:resources(${resourceSelect})`)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("downloads")
      .select(`id, downloaded_at, resource:resources(${resourceSelect})`)
      .eq("user_id", userId)
      .order("downloaded_at", { ascending: false })
      .limit(6),
    supabase
      .from("subject_bookmarks")
      .select("id, subject:subjects(id,code,name,short_name,credits)")
      .eq("user_id", userId)
      .limit(8),
    supabase
      .from("announcements")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(4),
    profile.branch_id && profile.semester_id
      ? supabase
          .from("resources")
          .select(resourceSelect)
          .eq("status", "approved")
          .eq("branch_id", profile.branch_id)
          .eq("semester_id", profile.semester_id)
          .order("download_count", { ascending: false })
          .limit(12)
      : supabase
          .from("resources")
          .select(resourceSelect)
          .eq("status", "approved")
          .order("download_count", { ascending: false })
          .limit(12),
    supabase
      .from("resource_views")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
    supabase
      .from("bookmarks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
    supabase
      .from("downloads")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
  ]);

  // Deduplicate by title / resource id so dual-branch subjects don't repeat
  const dedupeByTitle = <T extends { title?: string }>(items: T[]) => {
    const seen = new Set<string>();
    return items.filter((item) => {
      const key = (item.title || "").trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

  const uniqueViews: typeof viewsRes.data = [];
  const seenViewIds = new Set<string>();
  for (const v of viewsRes.data ?? []) {
    const resObj = Array.isArray(v.resource) ? v.resource[0] : v.resource;
    const rid = (resObj as { id?: string } | null)?.id;
    if (rid && !seenViewIds.has(rid)) {
      seenViewIds.add(rid);
      uniqueViews.push(v);
    }
  }

  return NextResponse.json({
    profile,
    counts: {
      viewed: viewsCountRes.count ?? uniqueViews.length,
      bookmarks: bookmarksCountRes.count ?? (bookmarksRes.data?.length ?? 0),
      downloads: downloadsCountRes.count ?? (downloadsRes.data?.length ?? 0),
    },
    recentlyViewed: uniqueViews.slice(0, 6),
    recentlyUploaded: dedupeByTitle(recentNotesRes.data ?? []).slice(0, 6),
    savedResources: bookmarksRes.data ?? [],
    downloadHistory: downloadsRes.data ?? [],
    bookmarkedSubjects: subjectBookmarksRes.data ?? [],
    announcements: announcementsRes.data ?? [],
    recommendations: dedupeByTitle(recommendationsRes.data ?? []).slice(0, 6),
  });
}
