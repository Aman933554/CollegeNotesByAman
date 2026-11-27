import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { DEFAULT_ACADEMIC_CATALOG } from "@/lib/academic-catalog";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const branchId = searchParams.get("branchId");
  const semesterId = searchParams.get("semesterId");

  if (!isSupabaseConfigured()) {
    const filteredSubjects = DEFAULT_ACADEMIC_CATALOG.subjects.filter((s) => {
      if (branchId && s.branch_id !== branchId) return false;
      if (semesterId && s.semester_id !== semesterId) return false;
      return true;
    });

    return NextResponse.json(
      {
        configured: false,
        branches: DEFAULT_ACADEMIC_CATALOG.branches,
        academicYears: DEFAULT_ACADEMIC_CATALOG.academicYears,
        semesters: DEFAULT_ACADEMIC_CATALOG.semesters,
        categories: DEFAULT_ACADEMIC_CATALOG.categories,
        subjects: filteredSubjects,
      },
      { status: 200 }
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database client unavailable" }, { status: 500 });
  }

  const [branchesRes, yearsRes, semestersRes, categoriesRes] = await Promise.all([
    supabase.from("branches").select("*").eq("is_active", true).order("display_order"),
    supabase.from("academic_years").select("*").eq("is_active", true).order("year_number"),
    supabase.from("semesters").select("*").eq("is_active", true).order("semester_number"),
    supabase.from("resource_categories").select("*").order("display_order"),
  ]);

  let subjectsQuery = supabase
    .from("subjects")
    .select("*, units(*), branch:branches(id,code,name,short_name), semester:semesters(id,semester_number,name,academic_year_id)")
    .eq("is_active", true)
    .order("code");

  if (branchId) subjectsQuery = subjectsQuery.eq("branch_id", branchId);
  if (semesterId) subjectsQuery = subjectsQuery.eq("semester_id", semesterId);

  const subjectsRes = await subjectsQuery;

  const branches =
    branchesRes.data && branchesRes.data.length > 0
      ? branchesRes.data
      : DEFAULT_ACADEMIC_CATALOG.branches;
  const academicYears =
    yearsRes.data && yearsRes.data.length > 0
      ? yearsRes.data
      : DEFAULT_ACADEMIC_CATALOG.academicYears;
  const semesters =
    semestersRes.data && semestersRes.data.length > 0
      ? semestersRes.data
      : DEFAULT_ACADEMIC_CATALOG.semesters;
  const categories =
    categoriesRes.data && categoriesRes.data.length > 0
      ? categoriesRes.data
      : DEFAULT_ACADEMIC_CATALOG.categories;

  // Merge fallback units if any DB subject doesn't have units populated yet
  const rawSubjects = subjectsRes.data ?? [];
  const enrichedSubjects = rawSubjects.map((sub) => {
    if (Array.isArray(sub.units) && sub.units.length > 0) return sub;
    const match = DEFAULT_ACADEMIC_CATALOG.subjects.find(
      (d) => d.code === sub.code
    );
    return match ? { ...sub, units: match.units } : sub;
  });

  return NextResponse.json({
    configured: true,
    branches,
    academicYears,
    semesters,
    categories,
    subjects: enrichedSubjects,
  });
}
