import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb, logLocalActivity } from "@/lib/local-db";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ctx = await getCurrentUserContext();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const resRow = db
      .prepare("SELECT title, resource_type FROM resources WHERE id = ?")
      .get(id) as { title?: string; resource_type?: string } | undefined;
    db.prepare("UPDATE resources SET view_count = view_count + 1 WHERE id = ?").run(id);
    if (ctx.userId) {
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO resource_views (id, user_id, resource_id, viewed_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT (user_id, resource_id) DO UPDATE SET viewed_at = excluded.viewed_at`
      ).run(randomUUID(), ctx.userId, id, now);
      const actType = resRow?.resource_type === "pyq" ? "pyq_access" : "view_note";
      const label = resRow?.resource_type === "pyq" ? "Accessed PYQ" : "Viewed Note";
      logLocalActivity(db, ctx.userId, actType, `${label}: ${resRow?.title || "Study Resource"}`, 0);
    }
    return NextResponse.json({ ok: true });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ ok: false });
  }

  await supabase.rpc("record_resource_view", {
    p_resource_id: id,
    p_user_id: ctx.userId,
  });

  if (ctx.userId) {
    const { data: resRow } = await supabase
      .from("resources")
      .select("title, resource_type")
      .eq("id", id)
      .maybeSingle();
    const actType = resRow?.resource_type === "pyq" ? "pyq_access" : "view_note";
    const label = resRow?.resource_type === "pyq" ? "Accessed PYQ" : "Viewed Note";
    await supabase.from("user_activity").insert({
      user_id: ctx.userId,
      activity_type: actType,
      title: `${label}: ${(resRow?.title || "Study Resource").slice(0, 80)}`,
      points_earned: 0,
    });
  }

  return NextResponse.json({ ok: true });
}
