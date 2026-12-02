import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { DEFAULT_ACADEMIC_CATALOG } from "@/lib/academic-catalog";
import { getLocalDb, hydrateLocalResource } from "@/lib/local-db";
import { expandSearchToken, parseSearchQuery } from "@/lib/search-query";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const branchId = searchParams.get("branchId");
  const yearId = searchParams.get("yearId");
  const semesterId = searchParams.get("semesterId");
  const subjectId = searchParams.get("subjectId");
  const unitId = searchParams.get("unitId");
  const groupType = searchParams.get("groupType");
  const categorySlug = searchParams.get("category");
  const university = searchParams.get("university");
  const examYear = searchParams.get("examYear");
  const examSession = searchParams.get("examSession");
  const examType = searchParams.get("examType");
  const queryText = searchParams.get("q")?.trim();
  const sort = searchParams.get("sort") || "recent";
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = Math.min(48, Math.max(1, Number(searchParams.get("pageSize") || 12)));

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    let categoryIds: string[] | null = null;
    if (groupType || categorySlug) {
      categoryIds = DEFAULT_ACADEMIC_CATALOG.categories
        .filter((c) => {
          if (groupType && c.group_type !== groupType) return false;
          if (categorySlug && c.slug !== categorySlug) return false;
          return true;
        })
        .map((c) => c.id);
      if (categoryIds.length === 0) {
        return NextResponse.json({
          configured: true,
          mode: "local",
          resources: [],
          total: 0,
          page,
          pageSize,
        });
      }
    }

    const conditions = ["status = 'approved'"];
    const args: Array<string | number> = [];

    if (categoryIds) {
      conditions.push(`category_id IN (${categoryIds.map(() => "?").join(",")})`);
      args.push(...categoryIds);
    }
    if (branchId) {
      conditions.push("branch_id = ?");
      args.push(branchId);
    }
    if (yearId) {
      conditions.push("academic_year_id = ?");
      args.push(yearId);
    }
    if (semesterId) {
      conditions.push("semester_id = ?");
      args.push(semesterId);
    }
    if (subjectId) {
      conditions.push("subject_id = ?");
      args.push(subjectId);
    }
    if (unitId) {
      conditions.push("unit_id = ?");
      args.push(unitId);
    }
    if (university) {
      conditions.push("LOWER(university) LIKE ?");
      args.push(`%${university.toLowerCase()}%`);
    }
    if (examYear) {
      conditions.push("exam_year = ?");
      args.push(Number(examYear));
    }
    if (examSession) {
      conditions.push("exam_session = ?");
      args.push(examSession);
    }
    if (examType) {
      conditions.push("exam_type = ?");
      args.push(examType);
    }
    if (queryText) {
      const parsed = parseSearchQuery(queryText);

      if (parsed.yearNumber && !yearId) {
        const matchedYear = DEFAULT_ACADEMIC_CATALOG.academicYears.find(
          (y) => y.year_number === parsed.yearNumber
        );
        if (matchedYear) {
          conditions.push("academic_year_id = ?");
          args.push(matchedYear.id);
        }
      }

      if (parsed.semesterNumber && !semesterId) {
        const matchedSem = DEFAULT_ACADEMIC_CATALOG.semesters.find(
          (s) => s.semester_number === parsed.semesterNumber
        );
        if (matchedSem) {
          conditions.push("semester_id = ?");
          args.push(matchedSem.id);
        }
      }

      if (parsed.unitNumber && !unitId) {
        const uNum = parsed.unitNumber;
        const unitPattern = `%unit ${uNum}%`;
        const unitDashPattern = `%unit-${uNum}%`;
        const shortUnitPattern = `%u-${uNum}%`;
        conditions.push(
          "(LOWER(title) LIKE ? OR LOWER(title) LIKE ? OR LOWER(title) LIKE ? OR LOWER(COALESCE(description,'')) LIKE ?)"
        );
        args.push(unitPattern, unitDashPattern, shortUnitPattern, unitPattern);
      }

      for (const token of parsed.tokens) {
        const variants = expandSearchToken(token);
        const tokenClauses: string[] = [];

        for (const v of variants) {
          const vLike = `%${v}%`;
          tokenClauses.push(
            "LOWER(title) LIKE ?",
            "LOWER(COALESCE(description,'')) LIKE ?",
            "LOWER(topics_json) LIKE ?",
            "LOWER(file_name) LIKE ?"
          );
          args.push(vLike, vLike, vLike, vLike);
        }

        const matchingSubIds = DEFAULT_ACADEMIC_CATALOG.subjects
          .filter((s) =>
            variants.some(
              (v) =>
                s.code.toLowerCase().includes(v) ||
                s.name.toLowerCase().includes(v) ||
                (s.short_name || "").toLowerCase().includes(v) ||
                (s.description || "").toLowerCase().includes(v)
            )
          )
          .map((s) => s.id);

        if (matchingSubIds.length > 0) {
          tokenClauses.push(`subject_id IN (${matchingSubIds.map(() => "?").join(",")})`);
          args.push(...matchingSubIds);
        }

        const matchingBranchIds = DEFAULT_ACADEMIC_CATALOG.branches
          .filter((b) =>
            variants.some(
              (v) =>
                b.code.toLowerCase().includes(v) ||
                b.name.toLowerCase().includes(v) ||
                b.short_name.toLowerCase().includes(v)
            )
          )
          .map((b) => b.id);

        if (matchingBranchIds.length > 0) {
          tokenClauses.push(`branch_id IN (${matchingBranchIds.map(() => "?").join(",")})`);
          args.push(...matchingBranchIds);
        }

        conditions.push(`(${tokenClauses.join(" OR ")})`);
      }
    }

    const where = conditions.join(" AND ");
    const orderBy =
      sort === "popular"
        ? "download_count DESC"
        : sort === "rating"
          ? "avg_rating DESC"
          : "created_at DESC";

    const countRow = db
      .prepare(
        branchId
          ? `SELECT COUNT(*) as cnt FROM resources WHERE ${where}`
          : `SELECT COUNT(DISTINCT COALESCE(NULLIF(file_path, ''), id)) as cnt FROM resources WHERE ${where}`
      )
      .get(...args) as { cnt: number };

    const offset = (page - 1) * pageSize;
    const rows = db
      .prepare(
        branchId
          ? `SELECT * FROM resources WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`
          : `SELECT * FROM resources WHERE ${where} GROUP BY COALESCE(NULLIF(file_path, ''), id) ORDER BY ${orderBy} LIMIT ? OFFSET ?`
      )
      .all(...args, pageSize, offset) as Array<Record<string, unknown>>;

    return NextResponse.json({
      configured: true,
      mode: "local",
      resources: rows.map((r) => hydrateLocalResource(r, db)),
      total: Number(countRow?.cnt ?? 0),
      page,
      pageSize,
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  let categoryIds: string[] | null = null;

  if (groupType || categorySlug) {
    let catQuery = supabase.from("resource_categories").select("id");
    if (groupType) catQuery = catQuery.eq("group_type", groupType);
    if (categorySlug) catQuery = catQuery.eq("slug", categorySlug);
    const { data: cats } = await catQuery;
    categoryIds = (cats ?? []).map((c) => c.id);
    if (categoryIds.length === 0) {
      return NextResponse.json({
        configured: true,
        resources: [],
        total: 0,
        page,
        pageSize,
      });
    }
  }

  let dbQuery = supabase
    .from("resources")
    .select(
      `*,
      category:resource_categories(id,slug,name,group_type),
      branch:branches(id,code,short_name),
      semester:semesters(id,semester_number,name),
      subject:subjects(id,code,name,short_name),
      unit:units(id,unit_number,title),
      uploader:profiles!resources_uploaded_by_fkey(id,full_name,avatar_url,role)`,
      { count: "exact" }
    )
    .eq("status", "approved");

  if (categoryIds) dbQuery = dbQuery.in("category_id", categoryIds);
  if (branchId) dbQuery = dbQuery.eq("branch_id", branchId);
  if (yearId) dbQuery = dbQuery.eq("academic_year_id", yearId);
  if (semesterId) dbQuery = dbQuery.eq("semester_id", semesterId);
  if (subjectId) dbQuery = dbQuery.eq("subject_id", subjectId);
  if (unitId) dbQuery = dbQuery.eq("unit_id", unitId);
  if (university) dbQuery = dbQuery.ilike("university", `%${university}%`);
  if (examYear) dbQuery = dbQuery.eq("exam_year", Number(examYear));
  if (examSession) dbQuery = dbQuery.eq("exam_session", examSession);
  if (examType) dbQuery = dbQuery.eq("exam_type", examType);
  if (queryText) {
    const parsed = parseSearchQuery(queryText);

    const [{ data: allSubjects }, { data: allBranches }, { data: allYears }, { data: allSemesters }] =
      await Promise.all([
        supabase.from("subjects").select("id,code,name,short_name"),
        supabase.from("branches").select("id,code,name,short_name"),
        parsed.yearNumber && !yearId
          ? supabase.from("academic_years").select("id,year_number").eq("year_number", parsed.yearNumber)
          : Promise.resolve({ data: null }),
        parsed.semesterNumber && !semesterId
          ? supabase.from("semesters").select("id,semester_number").eq("semester_number", parsed.semesterNumber)
          : Promise.resolve({ data: null }),
      ]);

    if (allYears && allYears.length > 0) {
      dbQuery = dbQuery.in(
        "academic_year_id",
        allYears.map((y) => y.id)
      );
    }

    if (allSemesters && allSemesters.length > 0) {
      dbQuery = dbQuery.in(
        "semester_id",
        allSemesters.map((s) => s.id)
      );
    }

    if (parsed.unitNumber && !unitId) {
      const uNum = parsed.unitNumber;
      dbQuery = dbQuery.or(
        `title.ilike.%Unit ${uNum}%,title.ilike.%Unit-${uNum}%,title.ilike.%U-${uNum}%,description.ilike.%Unit ${uNum}%`
      );
    }

    for (const token of parsed.tokens) {
      const variants = expandSearchToken(token);
      const orClauses: string[] = [];

      for (const v of variants) {
        orClauses.push(
          `title.ilike.%${v}%`,
          `description.ilike.%${v}%`,
          `file_name.ilike.%${v}%`,
          `university.ilike.%${v}%`
        );
      }

      const matchingSubjectIds = (allSubjects ?? [])
        .filter((s) =>
          variants.some(
            (v) =>
              s.code.toLowerCase().includes(v) ||
              s.name.toLowerCase().includes(v) ||
              (s.short_name || "").toLowerCase().includes(v)
          )
        )
        .map((s) => s.id);

      if (matchingSubjectIds.length > 0) {
        orClauses.push(`subject_id.in.(${matchingSubjectIds.join(",")})`);
      }

      const matchingBranchIds = (allBranches ?? [])
        .filter((b) =>
          variants.some(
            (v) =>
              b.code.toLowerCase().includes(v) ||
              b.name.toLowerCase().includes(v) ||
              b.short_name.toLowerCase().includes(v)
          )
        )
        .map((b) => b.id);

      if (matchingBranchIds.length > 0) {
        orClauses.push(`branch_id.in.(${matchingBranchIds.join(",")})`);
      }

      dbQuery = dbQuery.or(orClauses.join(","));
    }
  }

  if (sort === "popular") {
    dbQuery = dbQuery.order("download_count", { ascending: false });
  } else if (sort === "rating") {
    dbQuery = dbQuery.order("avg_rating", { ascending: false });
  } else {
    dbQuery = dbQuery.order("created_at", { ascending: false });
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  if (!branchId) {
    dbQuery = dbQuery.range(0, 599);
    const { data, error } = await dbQuery;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const seen = new Set<string>();
    const deduped: typeof data = [];
    for (const item of data ?? []) {
      const subCode = (item.subject as { code?: string } | null)?.code || "";
      const key = subCode ? `${subCode}::${item.title}` : (item.file_path || item.file_url || item.id);
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(item);
    }

    return NextResponse.json({
      configured: true,
      mode: "supabase",
      resources: deduped.slice(from, to + 1),
      total: deduped.length,
      page,
      pageSize,
    });
  }

  dbQuery = dbQuery.range(from, to);

  const { data, count, error } = await dbQuery;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    configured: true,
    mode: "supabase",
    resources: data ?? [],
    total: count ?? 0,
    page,
    pageSize,
  });
}
