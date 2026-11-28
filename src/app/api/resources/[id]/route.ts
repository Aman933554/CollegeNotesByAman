import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getCurrentUserContext, requireApiAuth } from "@/lib/auth";
import { getStorageBucket, isSupabaseConfigured } from "@/lib/env";
import { getLocalDb, getLocalUploadsDir, hydrateLocalResource } from "@/lib/local-db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const row = db.prepare("SELECT * FROM resources WHERE id = ?").get(id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }

    const resource = hydrateLocalResource(row, db);
    const relatedRows = db
      .prepare(
        "SELECT * FROM resources WHERE status = 'approved' AND subject_id = ? AND id != ? ORDER BY download_count DESC LIMIT 4"
      )
      .all(resource.subject_id, resource.id) as Array<Record<string, unknown>>;

    const ratingRows = db
      .prepare(
        `SELECT r.id, r.rating, r.review, r.created_at, p.id as uid, p.full_name
         FROM ratings r LEFT JOIN profiles p ON r.user_id = p.id
         WHERE r.resource_id = ? ORDER BY r.created_at DESC LIMIT 10`
      )
      .all(id) as Array<Record<string, unknown>>;

    return NextResponse.json({
      resource,
      previewUrl: `/api/files/${resource.file_path}`,
      related: relatedRows.map((r) => hydrateLocalResource(r, db)),
      ratings: ratingRows.map((rr) => ({
        id: rr.id,
        rating: rr.rating,
        review: rr.review,
        created_at: rr.created_at,
        user: { id: rr.uid, full_name: rr.full_name || "Student" },
      })),
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const { data: resource, error } = await supabase
    .from("resources")
    .select(
      `*,
      category:resource_categories(id,slug,name,group_type),
      branch:branches(id,code,name,short_name),
      semester:semesters(id,semester_number,name),
      subject:subjects(id,code,name,short_name),
      unit:units(id,unit_number,title),
      uploader:profiles!resources_uploaded_by_fkey(id,full_name,avatar_url,role)`
    )
    .eq("id", id)
    .single();

  if (error || !resource) {
    return NextResponse.json({ error: "Resource not found" }, { status: 404 });
  }

  const adminClient = createAdminClient();
  const storageClient = adminClient ?? supabase;
  const bucket = getStorageBucket();
  let previewUrl: string | null = resource.file_url || null;

  if (resource.file_path) {
    const { data: signed } = await storageClient.storage
      .from(bucket)
      .createSignedUrl(resource.file_path, 3600);
    if (signed?.signedUrl) {
      previewUrl = signed.signedUrl;
    }
  }

  const { data: related } = await supabase
    .from("resources")
    .select(
      `*,
      category:resource_categories(id,slug,name,group_type),
      branch:branches(id,code,name,short_name),
      semester:semesters(id,semester_number,name),
      subject:subjects(id,code,name,short_name),
      unit:units(id,unit_number,title),
      uploader:profiles!resources_uploaded_by_fkey(id,full_name,avatar_url,role)`
    )
    .eq("status", "approved")
    .eq("subject_id", resource.subject_id)
    .neq("id", resource.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const { data: ratings } = await supabase
    .from("ratings")
    .select("id,rating,review,created_at,user:profiles(id,full_name)")
    .eq("resource_id", id)
    .order("created_at", { ascending: false })
    .limit(10);

  return NextResponse.json({
    resource,
    previewUrl,
    related: related ?? [],
    ratings: ratings ?? [],
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.profile) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const existing = db
      .prepare("SELECT * FROM resources WHERE id = ?")
      .get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }
    const isAdmin = auth.ctx.profile.role === "admin";
    const isOwnerPending =
      existing.uploaded_by === auth.ctx.userId && existing.status === "pending";
    if (!isAdmin && !isOwnerPending) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    db.prepare(
      "UPDATE resources SET title = ?, description = ?, updated_at = ? WHERE id = ?"
    ).run(
      body.title ?? existing.title,
      body.description ?? existing.description,
      new Date().toISOString(),
      id
    );
    const updated = db.prepare("SELECT * FROM resources WHERE id = ?").get(id) as Record<string, unknown>;
    return NextResponse.json({ resource: hydrateLocalResource(updated, db) });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const { data: existing } = await supabase
    .from("resources")
    .select("id, uploaded_by, status")
    .eq("id", id)
    .single();

  if (!existing) {
    return NextResponse.json({ error: "Resource not found" }, { status: 404 });
  }

  const isAdmin = auth.ctx.profile.role === "admin";
  const isOwnerPending =
    existing.uploaded_by === auth.ctx.userId && existing.status === "pending";

  if (!isAdmin && !isOwnerPending) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const allowedFields: Record<string, unknown> = {};
  const editable = [
    "title",
    "description",
    "unit_id",
    "subject_id",
    "semester_id",
    "branch_id",
    "university",
    "exam_year",
    "exam_session",
    "exam_type",
    "topics",
    "tags",
  ];

  for (const key of editable) {
    if (key in body) allowedFields[key] = body[key];
  }

  if (isAdmin && "is_featured" in body) {
    allowedFields.is_featured = Boolean(body.is_featured);
  }

  const { data: updated, error } = await supabase
    .from("resources")
    .update(allowedFields)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ resource: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ctx = await getCurrentUserContext();
  if (!ctx.userId || !ctx.profile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const existing = db
      .prepare("SELECT id, uploaded_by, status, file_path FROM resources WHERE id = ?")
      .get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }
    const isAdmin = ctx.profile.role === "admin";
    const isOwnerPending = existing.uploaded_by === ctx.userId && existing.status === "pending";
    if (!isAdmin && !isOwnerPending) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (existing.file_path) {
      const fullPath = path.join(getLocalUploadsDir(), String(existing.file_path));
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    }
    db.prepare("DELETE FROM resources WHERE id = ?").run(id);
    return NextResponse.json({ deleted: true });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const { data: existing } = await supabase
    .from("resources")
    .select("id, uploaded_by, status, file_path")
    .eq("id", id)
    .single();

  if (!existing) {
    return NextResponse.json({ error: "Resource not found" }, { status: 404 });
  }

  const isAdmin = ctx.profile.role === "admin";
  const isOwnerPending = existing.uploaded_by === ctx.userId && existing.status === "pending";

  if (!isAdmin && !isOwnerPending) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const adminClient = createAdminClient();
  if (existing.file_path && adminClient) {
    await adminClient.storage.from(getStorageBucket()).remove([existing.file_path]);
  }

  const { error } = await supabase.from("resources").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
