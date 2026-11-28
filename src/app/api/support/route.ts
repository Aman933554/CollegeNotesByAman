import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getCurrentUserContext, requireApiRole } from "@/lib/auth";
import { supportMessageSchema } from "@/lib/validations";
import { isSupabaseConfigured } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getLocalDb } from "@/lib/local-db";
import { sendFeedbackNotificationEmails } from "@/lib/email";

export async function GET() {
  const auth = await requireApiRole(["admin"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const messages = db
      .prepare("SELECT * FROM support_messages ORDER BY created_at DESC LIMIT 100")
      .all();
    return NextResponse.json({ messages });
  }

  const admin = createAdminClient();
  const dbClient = admin ?? (await createClient());
  if (!dbClient) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const { data, error } = await dbClient
    .from("support_messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ messages: data ?? [] });
}

export async function POST(request: Request) {
  const rl = checkRateLimit(`support:${getClientIp(request)}`, 15, 300_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many feedback requests. Please wait a moment." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = supportMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please fill all support fields correctly." },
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
    await sendFeedbackNotificationEmails(parsed.data).catch(() => {});
    return NextResponse.json(
      { submitted: true, message: "Thank you! Your feedback has been received." },
      { status: 201 }
    );
  }

  const admin = createAdminClient();
  const dbClient = admin ?? (await createClient());
  if (!dbClient) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const { error } = await dbClient.from("support_messages").insert({
    user_id: ctx.userId,
    ...parsed.data,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await sendFeedbackNotificationEmails(parsed.data).catch(() => {});

  return NextResponse.json(
    { submitted: true, message: "Thank you! Your feedback has been received." },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const auth = await requireApiRole(["admin"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: { id?: string; status?: string };
  try {
    body = (await request.json()) as { id?: string; status?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  const status = body.status === "resolved" ? "resolved" : body.status === "open" ? "open" : null;
  if (!id || !status) {
    return NextResponse.json({ error: "Valid message id and status required" }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    db.prepare("UPDATE support_messages SET status = ? WHERE id = ?").run(status, id);
    return NextResponse.json({ ok: true });
  }

  const admin = createAdminClient();
  const dbClient = admin ?? (await createClient());
  if (!dbClient) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const { error } = await dbClient.from("support_messages").update({ status }).eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
