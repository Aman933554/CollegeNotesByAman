import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { DEFAULT_ACADEMIC_CATALOG } from "@/lib/academic-catalog";
import { getLocalDb, hydrateLocalResource } from "@/lib/local-db";
import { LandingClient } from "@/components/landing/landing-client";
import type { CommunityPost, ResourceItem, Subject } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const configured = isSupabaseConfigured();
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  let popularSubjects: Subject[] = [];
  let latestPyqs: ResourceItem[] = [];
  let recentNotes: ResourceItem[] = [];
  let recentPosts: CommunityPost[] = [];
  let resourceCount = 0;
  let studentCount = 0;
  let branches: Array<{ id: string; code: string }> = [];

  if (configured) {
    const supabase = await createClient();
    const admin = createAdminClient();
    if (supabase) {
      const [subRes, pyqCatRes, notesCatRes, resCountRes, postsRes, studentCountRes, branchesRes] =
        await Promise.all([
          supabase
            .from("subjects")
            .select("*")
            .eq("is_active", true)
            .order("code")
            .limit(6),
          supabase.from("resource_categories").select("id").eq("slug", "pyq").maybeSingle(),
          supabase.from("resource_categories").select("id").eq("slug", "notes").maybeSingle(),
          supabase
            .from("resources")
            .select("*", { count: "exact", head: true })
            .eq("status", "approved"),
          supabase
            .from("community_posts")
            .select("id,title,post_type,likes_count,comments_count,created_at,author:profiles!community_posts_user_id_fkey(full_name)")
            .order("created_at", { ascending: false })
            .limit(3),
          (admin ?? supabase)
            .from("profiles")
            .select("*", { count: "exact", head: true })
            .eq("is_active", true),
          supabase.from("branches").select("id, code").eq("is_active", true),
        ]);

      branches = (branchesRes.data as Array<{ id: string; code: string }>) ?? [];

      popularSubjects = (subRes.data as Subject[]) ?? [];
      resourceCount = resCountRes.count ?? 0;
      studentCount = studentCountRes.count ?? 0;
      recentPosts = (postsRes.data as unknown as CommunityPost[]) ?? [];

      const [pyqsRes, notesRes] = await Promise.all([
        pyqCatRes.data?.id
          ? supabase
            .from("resources")
            .select("*, subject:subjects(code,name)")
            .eq("status", "approved")
            .eq("category_id", pyqCatRes.data.id)
            .order("created_at", { ascending: false })
            .limit(4)
          : Promise.resolve({ data: [] }),
        notesCatRes.data?.id
          ? supabase
            .from("resources")
            .select("*, subject:subjects(code,name)")
            .eq("status", "approved")
            .eq("category_id", notesCatRes.data.id)
            .order("created_at", { ascending: false })
            .limit(4)
          : Promise.resolve({ data: [] }),
      ]);

      latestPyqs = (pyqsRes.data as ResourceItem[]) ?? [];
      recentNotes = (notesRes.data as ResourceItem[]) ?? [];
    }
  } else {
    const db = getLocalDb();
    const pyqRows = db
      .prepare(
        "SELECT * FROM resources WHERE status = 'approved' AND resource_type = 'pyq' ORDER BY created_at DESC LIMIT 4"
      )
      .all() as Array<Record<string, unknown>>;
    const noteRows = db
      .prepare(
        "SELECT * FROM resources WHERE status = 'approved' AND resource_type = 'notes' ORDER BY created_at DESC LIMIT 4"
      )
      .all() as Array<Record<string, unknown>>;
    const countRow = db
      .prepare("SELECT COUNT(*) as cnt FROM resources WHERE status = 'approved'")
      .get() as { cnt: number };
    const studentRow = db
      .prepare("SELECT COUNT(*) as cnt FROM profiles WHERE is_active = 1")
      .get() as { cnt: number };
    const postRows = db
      .prepare(
        "SELECT id,title,post_type,likes_count,comments_count,created_at FROM community_posts ORDER BY created_at DESC LIMIT 3"
      )
      .all() as unknown as CommunityPost[];

    latestPyqs = pyqRows.map((r) => hydrateLocalResource(r, db));
    recentNotes = noteRows.map((r) => hydrateLocalResource(r, db));
    resourceCount = Number(countRow?.cnt ?? 0);
    studentCount = Number(studentRow?.cnt ?? 0);
    recentPosts = postRows;
  }

  const fallbackPopularCodes = ["BCS301", "BCS401", "BCS501", "BAI501", "BCS603", "BAI701"];
  if (popularSubjects.length === 0) {
    popularSubjects = DEFAULT_ACADEMIC_CATALOG.subjects
      .filter((s) => fallbackPopularCodes.includes(s.code))
      .slice(0, 6);
  }

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: "AKTU Notes",
    description:
      "B.Tech CSE and CSE (AI & ML) learning ecosystem with AKTU notes, PYQs, Quantum PDFs, syllabus, and AI exam preparation.",
    url: baseUrl,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />
      <LandingClient
        configured={true}
        popularSubjects={popularSubjects}
        latestPyqs={latestPyqs}
        recentNotes={recentNotes}
        recentPosts={recentPosts}
        resourceCount={resourceCount}
        studentCount={studentCount}
        branches={branches}
      />
    </>
  );
}
