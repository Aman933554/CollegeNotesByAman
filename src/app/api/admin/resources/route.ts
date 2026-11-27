import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiRole } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb, hydrateLocalResource } from "@/lib/local-db";

export async function GET(request: Request) {
  const auth = await requireApiRole(["admin"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "all";

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const rows = (
      status !== "all"
        ? db
            .prepare("SELECT * FROM resources WHERE status = ? ORDER BY created_at DESC LIMIT 100")
            .all(status)
        : db.prepare("SELECT * FROM resources ORDER BY created_at DESC LIMIT 100").all()
    ) as Array<Record<string, unknown>>;

    return NextResponse.json({
      resources: rows.map((r) => hydrateLocalResource(r, db)),
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  let query = supabase
    .from("resources")
    .select(
      `*,
      category:resource_categories(slug,name),
      branch:branches(code,short_name),
      semester:semesters(semester_number,name),
      subject:subjects(code,name),
      uploader:profiles!resources_uploaded_by_fkey(id,full_name,email,role)`
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (status !== "all") {
    query = query.eq("status", status);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ resources: data ?? [] });
}

export async function PATCH(request: Request) {
  const auth = await requireApiRole(["admin"]);
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const { id, action, rejection_reason } = body;

  if (!id || !["approve", "reject"].includes(action)) {
    return NextResponse.json({ error: "Invalid moderation action" }, { status: 400 });
  }

  const status = action === "approve" ? "approved" : "rejected";

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const now = new Date().toISOString();
    db.prepare(
      "UPDATE resources SET status = ?, rejection_reason = ?, updated_at = ? WHERE id = ?"
    ).run(
      status,
      action === "reject" ? rejection_reason || "Does not meet guidelines" : null,
      now,
      id
    );
    const updated = db.prepare("SELECT * FROM resources WHERE id = ?").get(id) as
      | Record<string, unknown>
      | undefined;

    if (updated?.uploaded_by) {
      db.prepare(
        "INSERT INTO notifications (id, user_id, title, message, type, link_url, is_read, created_at) VALUES (?, ?, ?, ?, 'approval', ?, 0, ?)"
      ).run(
        randomUUID(),
        String(updated.uploaded_by),
        action === "approve" ? "Resource Approved & Published" : "Resource Needs Revision",
        action === "approve"
          ? `Your upload "${String(updated.title)}" has been approved and is now live.`
          : `Your upload "${String(updated.title)}" was rejected.`,
        action === "approve" ? "/notes" : "/contributor",
        now
      );
    }
    return NextResponse.json({ resource: updated });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const { data: updated, error } = await supabase
    .from("resources")
    .update({
      status,
      rejection_reason: action === "reject" ? rejection_reason || "Does not meet guidelines" : null,
      reviewed_by: auth.ctx.userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id, title, uploaded_by, resource_type")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (updated?.uploaded_by) {
    await supabase.from("notifications").insert({
      user_id: updated.uploaded_by,
      title:
        action === "approve"
          ? "Resource Approved & Published"
          : "Resource Needs Revision",
      message:
        action === "approve"
          ? `Your upload "${updated.title}" has been approved and is now live on STUDYVERSE.`
          : `Your upload "${updated.title}" was rejected: ${rejection_reason || "Check guidelines."}`,
      type: "approval",
      link_url: action === "approve" ? "/notes" : "/contributor",
    });
  }

  return NextResponse.json({ resource: updated });
}
