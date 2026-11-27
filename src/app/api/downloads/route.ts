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
         WHERE d.user_id = ? ORDER BY d.downloaded_at DESC LIMIT 50`
      )
      .all(auth.ctx.userId) as Array<Record<string, unknown>>;
    return NextResponse.json({
      downloads: rows.map((d) => ({
        id: String(d.dl_id),
        downloaded_at: String(d.downloaded_at),
        resource: hydrateLocalResource(d, db),
      })),
    });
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
        id,title,file_name,file_size_bytes,resource_type,download_count,avg_rating,
        category:resource_categories(slug,name,group_type),
        subject:subjects(code,name),
        semester:semesters(semester_number,name),
        branch:branches(code,short_name)
      )`
    )
    .eq("user_id", auth.ctx.userId)
    .order("downloaded_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ downloads: data ?? [] });
}
