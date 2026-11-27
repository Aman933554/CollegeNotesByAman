import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { DEFAULT_ACADEMIC_CATALOG } from "@/lib/academic-catalog";
import { getLocalDb, hydrateLocalResource, logLocalActivity } from "@/lib/local-db";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const bRows = db
      .prepare(
        `SELECT b.*, r.id as r_id, r.title, r.description, r.category_id, r.resource_type,
                r.branch_id, r.academic_year_id, r.semester_id, r.subject_id, r.unit_id,
                r.uploaded_by, r.file_path, r.file_name, r.file_size_bytes, r.mime_type,
                r.university, r.exam_year, r.exam_session, r.exam_type, r.topics_json,
                r.tags_json, r.status, r.download_count, r.view_count, r.avg_rating,
                r.rating_count, r.is_featured, r.created_at as r_created_at, r.updated_at as r_updated_at
         FROM bookmarks b JOIN resources r ON b.resource_id = r.id
         WHERE b.user_id = ? ORDER BY b.created_at DESC`
      )
      .all(auth.ctx.userId) as Array<Record<string, unknown>>;

    const sbRows = db
      .prepare("SELECT * FROM subject_bookmarks WHERE user_id = ?")
      .all(auth.ctx.userId) as Array<{ id: string; subject_id: string }>;

    const collections = db
      .prepare("SELECT * FROM bookmark_collections WHERE user_id = ? ORDER BY created_at ASC")
      .all(auth.ctx.userId);

    return NextResponse.json({
      bookmarks: bRows.map((b) => ({
        id: b.id,
        user_id: b.user_id,
        resource_id: b.resource_id,
        collection_id: b.collection_id,
        collection_name: b.collection_name,
        notes_memo: b.notes_memo,
        created_at: b.created_at,
        resource: hydrateLocalResource(
          { ...b, id: b.r_id, created_at: b.r_created_at, updated_at: b.r_updated_at },
          db
        ),
      })),
      subjectBookmarks: sbRows
        .map((sb) => ({
          id: sb.id,
          subject: DEFAULT_ACADEMIC_CATALOG.subjects.find((s) => s.id === sb.subject_id),
        }))
        .filter((x) => Boolean(x.subject)),
      collections,
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const [bookmarksRes, subjectBookmarksRes, collectionsRes] = await Promise.all([
    supabase
      .from("bookmarks")
      .select(
        `*,
        resource:resources(
          *,
          category:resource_categories(id,slug,name,group_type),
          subject:subjects(id,code,name,short_name),
          semester:semesters(id,semester_number,name),
          branch:branches(id,code,short_name)
        )`
      )
      .eq("user_id", auth.ctx.userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("subject_bookmarks")
      .select("*, subject:subjects(*, branch:branches(code,short_name), semester:semesters(semester_number,name))")
      .eq("user_id", auth.ctx.userId),
    supabase
      .from("bookmark_collections")
      .select("*")
      .eq("user_id", auth.ctx.userId)
      .order("created_at", { ascending: true }),
  ]);

  return NextResponse.json({
    bookmarks: bookmarksRes.data ?? [],
    subjectBookmarks: subjectBookmarksRes.data ?? [],
    collections: collectionsRes.data ?? [],
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const now = new Date().toISOString();
    if (body.subjectId) {
      const id = randomUUID();
      db.prepare(
        "INSERT OR IGNORE INTO subject_bookmarks (id, user_id, subject_id, created_at) VALUES (?, ?, ?, ?)"
      ).run(id, auth.ctx.userId, body.subjectId, now);
      return NextResponse.json({ subjectBookmark: { id, subject_id: body.subjectId } }, { status: 201 });
    }
    if (!body.resourceId) {
      return NextResponse.json({ error: "resourceId or subjectId required" }, { status: 400 });
    }
    const id = randomUUID();
    db.prepare(
      `INSERT INTO bookmarks (id, user_id, resource_id, collection_id, collection_name, notes_memo, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (user_id, resource_id) DO UPDATE SET collection_name = excluded.collection_name`
    ).run(
      id,
      auth.ctx.userId,
      body.resourceId,
      body.collectionId || null,
      body.collectionName || "Saved",
      body.notesMemo || null,
      now
    );
    logLocalActivity(db, auth.ctx.userId, "bookmark", "Bookmarked study resource", 1);
    return NextResponse.json({ bookmark: { id, resource_id: body.resourceId } }, { status: 201 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  if (body.subjectId) {
    const { data, error } = await supabase
      .from("subject_bookmarks")
      .upsert(
        { user_id: auth.ctx.userId, subject_id: body.subjectId },
        { onConflict: "user_id,subject_id" }
      )
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ subjectBookmark: data }, { status: 201 });
  }

  if (!body.resourceId) {
    return NextResponse.json({ error: "resourceId or subjectId required" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("bookmarks")
    .upsert(
      {
        user_id: auth.ctx.userId,
        resource_id: body.resourceId,
        collection_id: body.collectionId || null,
        collection_name: body.collectionName || "Saved",
        notes_memo: body.notesMemo || null,
      },
      { onConflict: "user_id,resource_id" }
    )
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await supabase.from("user_activity").insert({
    user_id: auth.ctx.userId,
    activity_type: "bookmark",
    title: "Bookmarked study resource",
    points_earned: 1,
  });

  return NextResponse.json({ bookmark: data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const resourceId = searchParams.get("resourceId");
  const subjectId = searchParams.get("subjectId");

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    if (subjectId) {
      db.prepare("DELETE FROM subject_bookmarks WHERE user_id = ? AND subject_id = ?").run(
        auth.ctx.userId,
        subjectId
      );
      return NextResponse.json({ removed: true });
    }
    if (!resourceId) {
      return NextResponse.json({ error: "resourceId required" }, { status: 400 });
    }
    db.prepare("DELETE FROM bookmarks WHERE user_id = ? AND resource_id = ?").run(
      auth.ctx.userId,
      resourceId
    );
    return NextResponse.json({ removed: true });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  if (subjectId) {
    await supabase
      .from("subject_bookmarks")
      .delete()
      .eq("user_id", auth.ctx.userId)
      .eq("subject_id", subjectId);
    return NextResponse.json({ removed: true });
  }

  if (!resourceId) {
    return NextResponse.json({ error: "resourceId required" }, { status: 400 });
  }

  await supabase
    .from("bookmarks")
    .delete()
    .eq("user_id", auth.ctx.userId)
    .eq("resource_id", resourceId);

  return NextResponse.json({ removed: true });
}
