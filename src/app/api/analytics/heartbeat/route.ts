import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb } from "@/lib/local-db";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const ctx = await getCurrentUserContext();
  if (!ctx.userId) {
    return NextResponse.json({ ok: false }, { status: 200 });
  }

  let currentPage = "/dashboard";
  try {
    const body = (await request.json()) as { currentPage?: string };
    if (body?.currentPage && typeof body.currentPage === "string") {
      currentPage = body.currentPage.slice(0, 120);
    }
  } catch {
    // Default currentPage
  }

  const now = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    db.prepare(
      `INSERT INTO user_sessions (user_id, last_seen_at, current_page, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT (user_id) DO UPDATE SET last_seen_at = excluded.last_seen_at, current_page = excluded.current_page, updated_at = excluded.updated_at`
    ).run(ctx.userId, now, currentPage, now);

    db.prepare("UPDATE profiles SET last_active_at = ? WHERE id = ?").run(now, ctx.userId);
    return NextResponse.json({ ok: true, mode: "local", lastSeenAt: now });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ ok: false });
  }

  await Promise.all([
    supabase.from("user_sessions").upsert({
      user_id: ctx.userId,
      last_seen_at: now,
      current_page: currentPage,
      updated_at: now,
    }),
    supabase.from("profiles").update({ last_active_at: now }).eq("id", ctx.userId),
  ]);

  return NextResponse.json({ ok: true, mode: "supabase", lastSeenAt: now });
}
