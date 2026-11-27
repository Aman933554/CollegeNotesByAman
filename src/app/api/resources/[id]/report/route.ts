import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiAuth } from "@/lib/auth";
import { reportSchema } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb } from "@/lib/local-db";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const rl = checkRateLimit(`report:${auth.ctx.userId}`, 10, 300_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const body = await request.json();
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report details" }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const reportId = randomUUID();
    db.prepare(
      "INSERT INTO reports (id, user_id, resource_id, reason, details, status, created_at) VALUES (?, ?, ?, ?, ?, 'open', ?)"
    ).run(reportId, auth.ctx.userId, id, parsed.data.reason, parsed.data.details || null, new Date().toISOString());
    return NextResponse.json({ report: { id: reportId } }, { status: 201 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const { data, error } = await supabase
    .from("reports")
    .insert({
      user_id: auth.ctx.userId,
      resource_id: id,
      reason: parsed.data.reason,
      details: parsed.data.details || null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ report: data }, { status: 201 });
}
