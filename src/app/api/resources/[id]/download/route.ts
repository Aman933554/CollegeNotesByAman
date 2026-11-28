import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { requireApiAuth } from "@/lib/auth";
import { getStorageBucket, isSupabaseConfigured } from "@/lib/env";
import { getLocalDb } from "@/lib/local-db";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json(
      {
        error: "Please login or create a free account to download study notes and PDFs.",
        requiresAuth: true,
      },
      { status: 401 }
    );
  }
  const ctx = auth.ctx;

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const resource = db
      .prepare("SELECT id, title, file_path, file_name, status FROM resources WHERE id = ?")
      .get(id) as Record<string, unknown> | undefined;

    if (!resource || resource.status !== "approved") {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }

    db.prepare("UPDATE resources SET download_count = download_count + 1 WHERE id = ?").run(id);

    if (ctx.userId) {
      const now = new Date().toISOString();
      db.prepare(
        "INSERT INTO downloads (id, user_id, resource_id, downloaded_at) VALUES (?, ?, ?, ?)"
      ).run(randomUUID(), ctx.userId, id, now);
      db.prepare(
        "INSERT INTO user_activity (id, user_id, activity_type, title, points_earned, created_at) VALUES (?, ?, 'download_resource', ?, 2, ?)"
      ).run(randomUUID(), ctx.userId, `Downloaded: ${String(resource.title).slice(0, 60)}`, now);
    }

    return NextResponse.json({
      downloadUrl: `/api/files/${String(resource.file_path)}?download=${encodeURIComponent(
        String(resource.file_name)
      )}`,
      fileName: String(resource.file_name),
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const { data: resource } = await supabase
    .from("resources")
    .select("id, file_path, file_url, file_name, status")
    .eq("id", id)
    .single();

  if (!resource || resource.status !== "approved") {
    return NextResponse.json({ error: "Resource not found" }, { status: 404 });
  }

  await supabase.rpc("record_resource_download", {
    p_resource_id: id,
    p_user_id: ctx.userId,
  });

  const adminClient = createAdminClient();
  const storageClient = adminClient ?? supabase;
  let downloadUrl = resource.file_url || null;

  if (resource.file_path) {
    const { data: signed } = await storageClient.storage
      .from(getStorageBucket())
      .createSignedUrl(resource.file_path, 300, { download: resource.file_name });
    if (signed?.signedUrl) {
      downloadUrl = signed.signedUrl;
    }
  }

  return NextResponse.json({
    downloadUrl,
    fileName: resource.file_name,
  });
}
