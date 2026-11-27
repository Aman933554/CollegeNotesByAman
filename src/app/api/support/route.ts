import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/auth";
import { supportMessageSchema } from "@/lib/validations";
import { isSupabaseConfigured } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getLocalDb } from "@/lib/local-db";

export async function POST(request: Request) {
  const rl = checkRateLimit(`support:${getClientIp(request)}`, 5, 300_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many support requests" }, { status: 429 });
  }

  const body = await request.json();
  const parsed = supportMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please fill all support fields correctly." },
      { status: 400 }
    );
  }

  const ctx = await getCurrentUserContext();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    db.prepare(
      "INSERT INTO support_messages (id, user_id, name, email, subject, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'open', ?)"
    ).run(
      randomUUID(),
      ctx.userId,
      parsed.data.name,
      parsed.data.email,
      parsed.data.subject,
      parsed.data.message,
      new Date().toISOString()
    );
    return NextResponse.json({ submitted: true }, { status: 201 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const { error } = await supabase.from("support_messages").insert({
    user_id: ctx.userId,
    ...parsed.data,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ submitted: true }, { status: 201 });
}
