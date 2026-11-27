import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiRole } from "@/lib/auth";
import { resourceMetadataSchema } from "@/lib/validations";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_SIZE_BYTES,
} from "@/lib/academic-catalog";
import { getStorageBucket, isSupabaseConfigured } from "@/lib/env";
import { checkRateLimit } from "@/lib/rate-limit";
import { getLocalDb, getLocalUploadsDir, hydrateLocalResource } from "@/lib/local-db";

export async function POST(request: Request) {
  const auth = await requireApiRole(["contributor", "admin"]);
  if (auth.error || !auth.ctx?.profile) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const rl = checkRateLimit(`upload:${auth.ctx.userId}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many uploads. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }

    if (!ALLOWED_UPLOAD_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type. Upload PDF, DOC, DOCX, PNG, or JPG." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File size must be between 1 byte and 25 MB." },
        { status: 400 }
      );
    }

    const rawTopics = formData.get("topics")?.toString() || "";
    const rawTags = formData.get("tags")?.toString() || "";

    const parsed = resourceMetadataSchema.safeParse({
      title: formData.get("title")?.toString(),
      description: formData.get("description")?.toString() || "",
      category_id: formData.get("category_id")?.toString(),
      resource_type: formData.get("resource_type")?.toString(),
      branch_id: formData.get("branch_id")?.toString(),
      academic_year_id: formData.get("academic_year_id")?.toString(),
      semester_id: formData.get("semester_id")?.toString(),
      subject_id: formData.get("subject_id")?.toString(),
      unit_id: formData.get("unit_id")?.toString() || null,
      university: formData.get("university")?.toString() || "AKTU",
      exam_year: formData.get("exam_year")?.toString() || null,
      exam_session: formData.get("exam_session")?.toString() || null,
      exam_type: formData.get("exam_type")?.toString() || null,
      topics: rawTopics
        ? rawTopics.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      tags: rawTags
        ? rawTags.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid resource metadata", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${parsed.data.resource_type}/${Date.now()}_${safeName}`;
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const isAdmin = auth.ctx.profile.role === "admin";
    const status = isAdmin ? "approved" : "pending";

    if (!isSupabaseConfigured()) {
      const destPath = path.join(getLocalUploadsDir(), storagePath);
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.writeFileSync(destPath, fileBuffer);

      const db = getLocalDb();
      const id = randomUUID();
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO resources (
          id, title, description, category_id, resource_type, branch_id, academic_year_id,
          semester_id, subject_id, unit_id, uploaded_by, file_path, file_name, file_size_bytes,
          mime_type, university, exam_year, exam_session, exam_type, topics_json, tags_json,
          status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        parsed.data.title,
        parsed.data.description,
        parsed.data.category_id,
        parsed.data.resource_type,
        parsed.data.branch_id,
        parsed.data.academic_year_id,
        parsed.data.semester_id,
        parsed.data.subject_id,
        parsed.data.unit_id || null,
        auth.ctx.userId,
        storagePath,
        file.name,
        file.size,
        file.type,
        parsed.data.university || "AKTU",
        parsed.data.exam_year ?? null,
        parsed.data.exam_session ?? null,
        parsed.data.exam_type ?? null,
        JSON.stringify(parsed.data.topics ?? []),
        JSON.stringify(parsed.data.tags ?? []),
        status,
        now,
        now
      );

      const row = db.prepare("SELECT * FROM resources WHERE id = ?").get(id) as Record<string, unknown>;
      return NextResponse.json(
        {
          resource: hydrateLocalResource(row, db),
          message: isAdmin
            ? "Resource uploaded and published immediately."
            : "Resource uploaded and submitted for admin approval.",
        },
        { status: 201 }
      );
    }

    const supabase = await createClient();
    if (!supabase) {
      return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
    }

    const bucket = getStorageBucket();
    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(storagePath, fileBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Storage upload failed: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: inserted, error: insertError } = await supabase
      .from("resources")
      .insert({
        ...parsed.data,
        uploaded_by: auth.ctx.userId,
        file_path: storagePath,
        file_name: file.name,
        file_size_bytes: file.size,
        mime_type: file.type,
        status,
        reviewed_by: isAdmin ? auth.ctx.userId : null,
        reviewed_at: isAdmin ? new Date().toISOString() : null,
      })
      .select("*")
      .single();

    if (insertError) {
      await supabase.storage.from(bucket).remove([storagePath]);
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        resource: inserted,
        message: isAdmin
          ? "Resource uploaded and published immediately."
          : "Resource uploaded and submitted for admin approval.",
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
