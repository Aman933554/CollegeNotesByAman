import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb, hydrateLocalResource } from "@/lib/local-db";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const rows = db
      .prepare(
        `SELECT d.id as dl_id, d.downloaded_at, r.*
         FROM downloads d JOIN resources r ON d.resource_id = r.id
         WHERE d.user_id = ? ORDER BY d.downloaded_at DESC LIMIT 100`
      )
      .all(auth.ctx.userId) as Array<Record<string, unknown>>;

    const seen = new Map<string, { id: string; downloaded_at: string; count: number; resource: ReturnType<typeof hydrateLocalResource> }>();
    for (const d of rows) {
      const resource = hydrateLocalResource(d, db);
      const rid = String(resource.id);
      const existing = seen.get(rid);
      if (existing) {
        existing.count += 1;
      } else {
        seen.set(rid, {
          id: String(d.dl_id),
          downloaded_at: String(d.downloaded_at),
          count: 1,
          resource,
        });
      }
    }

    return NextResponse.json({ downloads: Array.from(seen.values()) });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const { data, error } = await supabase
    .from("downloads")
    .select(
      `id, downloaded_at,
      resource:resources(
        id,title,description,file_path,file_name,file_size_bytes,resource_type,download_count,view_count,avg_rating,rating_count,created_at,
        category:resource_categories(slug,name,group_type),
        subject:subjects(id,code,name),
        semester:semesters(semester_number,name),
        branch:branches(code,short_name)
      )`
    )
    .eq("user_id", auth.ctx.userId)
    .order("downloaded_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const seen = new Map<string, { id: string; downloaded_at: string; count: number; resource: unknown }>();
  for (const row of data ?? []) {
    const resObj = Array.isArray(row.resource) ? row.resource[0] : row.resource;
    const rid = (resObj as { id?: string } | null)?.id;
    if (!rid) continue;
    const existing = seen.get(rid);
    if (existing) {
      existing.count += 1;
    } else {
      seen.set(rid, {
        id: row.id,
        downloaded_at: row.downloaded_at,
        count: 1,
        resource: resObj,
      });
    }
  }

  return NextResponse.json({ downloads: Array.from(seen.values()) });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const resourceId = searchParams.get("resourceId");
  const clearAll = searchParams.get("all") === "true";

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    if (clearAll) {
      db.prepare("DELETE FROM downloads WHERE user_id = ?").run(auth.ctx.userId);
      return NextResponse.json({ deleted: true });
    }
    if (!resourceId) {
      return NextResponse.json({ error: "resourceId or all=true required" }, { status: 400 });
    }
    db.prepare("DELETE FROM downloads WHERE user_id = ? AND resource_id = ?").run(
      auth.ctx.userId,
      resourceId
    );
    return NextResponse.json({ deleted: true });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  if (clearAll) {
    await supabase.from("downloads").delete().eq("user_id", auth.ctx.userId);
    return NextResponse.json({ deleted: true });
  }

  if (!resourceId) {
    return NextResponse.json({ error: "resourceId or all=true required" }, { status: 400 });
  }

  await supabase
    .from("downloads")
    .delete()
    .eq("user_id", auth.ctx.userId)
    .eq("resource_id", resourceId);

  return NextResponse.json({ deleted: true });
}
