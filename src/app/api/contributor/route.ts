import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiAuth } from "@/lib/auth";
import { contributorApplicationSchema } from "@/lib/validations";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb, hydrateLocalResource } from "@/lib/local-db";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId || !auth.ctx?.profile) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const uploadRows = db
      .prepare("SELECT * FROM resources WHERE uploaded_by = ? ORDER BY created_at DESC")
      .all(auth.ctx.userId) as Array<Record<string, unknown>>;
    const appRow = db
      .prepare(
        "SELECT * FROM contributor_applications WHERE user_id = ? ORDER BY created_at DESC LIMIT 1"
      )
      .get(auth.ctx.userId);
    return NextResponse.json({
      role: auth.ctx.profile.role,
      uploads: uploadRows.map((r) => hydrateLocalResource(r, db)),
      application: appRow ?? null,
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const [uploadsRes, applicationRes] = await Promise.all([
    supabase
      .from("resources")
      .select(
        `*,
        category:resource_categories(slug,name),
        branch:branches(code,short_name),
        semester:semesters(semester_number,name),
        subject:subjects(code,name),
        unit:units(unit_number,title)`
      )
      .eq("uploaded_by", auth.ctx.userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("contributor_applications")
      .select("*")
      .eq("user_id", auth.ctx.userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  return NextResponse.json({
    role: auth.ctx.profile.role,
    uploads: uploadsRes.data ?? [],
    application: applicationRes.data ?? null,
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = contributorApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid application fields", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const existingPending = db
      .prepare(
        "SELECT id FROM contributor_applications WHERE user_id = ? AND status = 'pending'"
      )
      .get(auth.ctx.userId);
    if (existingPending) {
      return NextResponse.json(
        { error: "You already have a pending contributor application." },
        { status: 409 }
      );
    }
    const id = randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO contributor_applications (id, user_id, branch_id, semester_id, college_name, motivation, sample_work_url, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    ).run(
      id,
      auth.ctx.userId,
      parsed.data.branch_id || null,
      parsed.data.semester_id || null,
      parsed.data.college_name,
      parsed.data.motivation,
      parsed.data.sample_work_url || null,
      now
    );
    return NextResponse.json(
      { application: { id, status: "pending", motivation: parsed.data.motivation } },
      { status: 201 }
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const { data: existingPending } = await supabase
    .from("contributor_applications")
    .select("id")
    .eq("user_id", auth.ctx.userId)
    .eq("status", "pending")
    .maybeSingle();

  if (existingPending) {
    return NextResponse.json(
      { error: "You already have a pending contributor application." },
      { status: 409 }
    );
  }

  const { data, error } = await supabase
    .from("contributor_applications")
    .insert({
      user_id: auth.ctx.userId,
      college_name: parsed.data.college_name,
      branch_id: parsed.data.branch_id || null,
      semester_id: parsed.data.semester_id || null,
      motivation: parsed.data.motivation,
      sample_work_url: parsed.data.sample_work_url || null,
      status: "pending",
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ application: data }, { status: 201 });
}
