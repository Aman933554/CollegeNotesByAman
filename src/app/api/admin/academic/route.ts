import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiRole } from "@/lib/auth";
import { sendAnnouncementEmail } from "@/lib/email";
import { isResendConfigured, isSupabaseConfigured } from "@/lib/env";
import { getLocalDb } from "@/lib/local-db";

export async function GET() {
  const auth = await requireApiRole(["admin"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const reports = db
      .prepare(
        `SELECT rep.*, r.title as res_title, r.file_name as res_file, p.full_name as rep_name, p.email as rep_email
         FROM reports rep
         LEFT JOIN resources r ON rep.resource_id = r.id
         LEFT JOIN profiles p ON rep.user_id = p.id
         ORDER BY rep.created_at DESC LIMIT 50`
      )
      .all() as Array<Record<string, unknown>>;

    const announcements = db
      .prepare("SELECT * FROM announcements ORDER BY created_at DESC LIMIT 30")
      .all();

    return NextResponse.json({
      reports: reports.map((rep) => ({
        ...rep,
        resource: rep.resource_id
          ? { id: rep.resource_id, title: rep.res_title, file_name: rep.res_file }
          : null,
        reporter: rep.user_id
          ? { id: rep.user_id, full_name: rep.rep_name, email: rep.rep_email }
          : null,
      })),
      announcements,
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const [reportsRes, announcementsRes] = await Promise.all([
    supabase
      .from("reports")
      .select(
        "*, resource:resources(id,title,file_name), reporter:profiles!reports_user_id_fkey(id,full_name,email)"
      )
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  return NextResponse.json({
    reports: reportsRes.data ?? [],
    announcements: announcementsRes.data ?? [],
  });
}

export async function POST(request: Request) {
  const auth = await requireApiRole(["admin"]);
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    if (body.entity === "announcement") {
      const id = randomUUID();
      const now = new Date().toISOString();
      db.prepare(
        "INSERT INTO announcements (id, title, content, priority, is_active, created_at) VALUES (?, ?, ?, ?, 1, ?)"
      ).run(id, body.title, body.content, body.priority || "info", now);
      return NextResponse.json({ announcement: { id, title: body.title, content: body.content }, emailsSent: 0 }, { status: 201 });
    }
    return NextResponse.json(
      { error: "Dynamic subject/unit catalog mutations require Supabase PostgreSQL." },
      { status: 501 }
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  if (body.entity === "subject") {
    const { data, error } = await supabase
      .from("subjects")
      .insert({
        branch_id: body.branch_id,
        semester_id: body.semester_id,
        code: body.code,
        name: body.name,
        short_name: body.short_name || null,
        credits: Number(body.credits || 4),
        university: body.university || "AKTU",
        description: body.description || null,
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ subject: data }, { status: 201 });
  }

  if (body.entity === "unit") {
    const { data, error } = await supabase
      .from("units")
      .insert({
        subject_id: body.subject_id,
        unit_number: Number(body.unit_number),
        title: body.title,
        topics: Array.isArray(body.topics)
          ? body.topics
          : String(body.topics || "")
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
        lecture_hours: Number(body.lecture_hours || 8),
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ unit: data }, { status: 201 });
  }

  if (body.entity === "branch") {
    const { data, error } = await supabase
      .from("branches")
      .insert({
        code: body.code,
        name: body.name,
        short_name: body.short_name,
        description: body.description || null,
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ branch: data }, { status: 201 });
  }

  if (body.entity === "announcement") {
    const { data, error } = await supabase
      .from("announcements")
      .insert({
        title: body.title,
        content: body.content,
        priority: body.priority || "info",
        created_by: auth.ctx.userId,
        is_active: true,
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    let emailsSent = 0;
    if (body.sendEmail && isResendConfigured()) {
      const { data: students } = await supabase
        .from("profiles")
        .select("email")
        .eq("is_active", true)
        .limit(50);
      for (const s of students ?? []) {
        if (s.email) {
          const res = await sendAnnouncementEmail(s.email, body.title, body.content);
          if (res.sent) emailsSent += 1;
        }
      }
    }

    return NextResponse.json({ announcement: data, emailsSent }, { status: 201 });
  }

  return NextResponse.json({ error: "Unsupported entity" }, { status: 400 });
}

export async function PATCH(request: Request) {
  const auth = await requireApiRole(["admin"]);
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    if (body.reportId && ["resolved", "dismissed"].includes(body.status)) {
      db.prepare("UPDATE reports SET status = ? WHERE id = ?").run(body.status, body.reportId);
      return NextResponse.json({ report: { id: body.reportId, status: body.status } });
    }
    if (body.announcementId && typeof body.is_active === "boolean") {
      db.prepare("UPDATE announcements SET is_active = ? WHERE id = ?").run(
        body.is_active ? 1 : 0,
        body.announcementId
      );
      return NextResponse.json({ announcement: { id: body.announcementId } });
    }
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  if (body.reportId && ["resolved", "dismissed"].includes(body.status)) {
    const { data, error } = await supabase
      .from("reports")
      .update({
        status: body.status,
        resolved_by: auth.ctx.userId,
        resolved_at: new Date().toISOString(),
      })
      .eq("id", body.reportId)
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ report: data });
  }

  if (body.announcementId && typeof body.is_active === "boolean") {
    const { data, error } = await supabase
      .from("announcements")
      .update({ is_active: body.is_active })
      .eq("id", body.announcementId)
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ announcement: data });
  }

  return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
}
