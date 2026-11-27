import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb } from "@/lib/local-db";

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const name = String(body.name || "").trim();
  if (!name || name.length > 60) {
    return NextResponse.json({ error: "Valid collection name required" }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const id = randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      "INSERT OR IGNORE INTO bookmark_collections (id, user_id, name, description, color, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(id, auth.ctx.userId, name, body.description || null, body.color || "#3B82F6", now);
    return NextResponse.json(
      { collection: { id, user_id: auth.ctx.userId, name, created_at: now } },
      { status: 201 }
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const { data, error } = await supabase
    .from("bookmark_collections")
    .insert({
      user_id: auth.ctx.userId,
      name,
      description: body.description || null,
      color: body.color || "#3B82F6",
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ collection: data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Collection id required" }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    db.prepare("DELETE FROM bookmark_collections WHERE id = ? AND user_id = ?").run(
      id,
      auth.ctx.userId
    );
    return NextResponse.json({ deleted: true });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  await supabase
    .from("bookmark_collections")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.ctx.userId);

  return NextResponse.json({ deleted: true });
}
