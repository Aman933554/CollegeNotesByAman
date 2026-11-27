import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { DEFAULT_ACADEMIC_CATALOG } from "@/lib/academic-catalog";
import { getLocalDb, hydrateLocalResource } from "@/lib/local-db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  const type = searchParams.get("type") || "all";

  if (!q) {
    return NextResponse.json({
      configured: true,
      resources: [],
      subjects: [],
      units: [],
    });
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const qLike = `%${q.toLowerCase()}%`;
    const resRows = db
      .prepare(
        "SELECT * FROM resources WHERE status = 'approved' AND (LOWER(title) LIKE ? OR LOWER(COALESCE(description,'')) LIKE ? OR LOWER(topics_json) LIKE ?) ORDER BY download_count DESC LIMIT 18"
      )
      .all(qLike, qLike, qLike) as Array<Record<string, unknown>>;

    const qLower = q.toLowerCase();
    const subjects =
      type === "all" || type === "subjects"
        ? DEFAULT_ACADEMIC_CATALOG.subjects
          .filter(
            (s) =>
              s.name.toLowerCase().includes(qLower) ||
              s.code.toLowerCase().includes(qLower) ||
              (s.description || "").toLowerCase().includes(qLower)
          )
          .slice(0, 12)
        : [];

    const units =
      type === "all" || type === "syllabus"
        ? DEFAULT_ACADEMIC_CATALOG.subjects
          .flatMap((s) =>
            (s.units ?? []).map((u) => ({
              ...u,
              subject: {
                id: s.id,
                code: s.code,
                name: s.name,
                branch: s.branch,
                semester: s.semester,
              },
            }))
          )
          .filter(
            (u) =>
              u.title.toLowerCase().includes(qLower) ||
              (u.topics ?? []).some((t) => t.toLowerCase().includes(qLower))
          )
          .slice(0, 10)
        : [];

    return NextResponse.json({
      configured: true,
      resources: resRows.map((r) => hydrateLocalResource(r, db)),
      subjects,
      units,
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const [resourcesRes, subjectsRes, unitsRes] = await Promise.all([
    supabase
      .from("resources")
      .select(
        `id,title,description,resource_type,download_count,avg_rating,file_size_bytes,exam_year,created_at,
        category:resource_categories(slug,name,group_type),
        branch:branches(code,short_name),
        semester:semesters(semester_number,name),
        subject:subjects(code,name)`
      )
      .eq("status", "approved")
      .or(`title.ilike.%${q}%,description.ilike.%${q}%`)
      .order("download_count", { ascending: false })
      .limit(18),
    type === "all" || type === "subjects"
      ? supabase
        .from("subjects")
        .select("*, branch:branches(code,short_name), semester:semesters(semester_number,name)")
        .eq("is_active", true)
        .or(`name.ilike.%${q}%,code.ilike.%${q}%,description.ilike.%${q}%`)
        .limit(12)
      : Promise.resolve({ data: [] }),
    type === "all" || type === "syllabus"
      ? supabase
        .from("units")
        .select("*, subject:subjects(id,code,name,branch:branches(code,short_name),semester:semesters(semester_number,name))")
        .ilike("title", `%${q}%`)
        .limit(10)
      : Promise.resolve({ data: [] }),
  ]);

  return NextResponse.json({
    configured: true,
    resources: resourcesRes.data ?? [],
    subjects: subjectsRes.data ?? [],
    units: unitsRes.data ?? [],
  });
}
