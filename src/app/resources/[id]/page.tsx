import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Download, FileText, Star } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb, hydrateLocalResource } from "@/lib/local-db";
import { StudyverseLogo } from "@/components/brand/logo";
import { BackButton } from "@/components/ui/back-button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShareMenu } from "@/components/share/share-menu";
import { formatBytes, formatDate } from "@/lib/utils";
import type { ResourceItem } from "@/types/database";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const row = db
      .prepare("SELECT * FROM resources WHERE id = ? AND status = 'approved'")
      .get(id) as Record<string, unknown> | undefined;
    if (!row) return { title: "Study Resource | STUDYVERSE" };
    const r = hydrateLocalResource(row, db);
    const desc =
      r.description || `Download ${r.title} for ${r.subject?.code || ""} on STUDYVERSE.`;
    return {
      title: `${r.title} — ${r.subject?.code || "B.Tech"}`,
      description: desc,
      alternates: { canonical: `${baseUrl}/resources/${id}` },
    };
  }

  const supabase = await createClient();
  if (!supabase) return { title: "Study Resource | STUDYVERSE" };

  const { data } = await supabase
    .from("resources")
    .select("title, description, subject:subjects(code,name), semester:semesters(name)")
    .eq("id", id)
    .eq("status", "approved")
    .maybeSingle();

  if (!data) {
    return { title: "Resource Not Found" };
  }

  const subj = Array.isArray(data.subject) ? data.subject[0] : data.subject;
  const sem = Array.isArray(data.semester) ? data.semester[0] : data.semester;
  const desc =
    data.description ||
    `Download ${data.title} for ${subj?.code || ""} ${subj?.name || ""} (${sem?.name || "B.Tech"}) on STUDYVERSE.`;

  return {
    title: `${data.title} — ${subj?.code || "B.Tech"}`,
    description: desc,
    alternates: { canonical: `${baseUrl}/resources/${id}` },
    openGraph: {
      title: `${data.title} | STUDYVERSE`,
      description: desc,
      url: `${baseUrl}/resources/${id}`,
      type: "article",
    },
  };
}

export default async function PublicResourcePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  let resource: ResourceItem | null = null;

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const row = db
      .prepare("SELECT * FROM resources WHERE id = ? AND status = 'approved'")
      .get(id) as Record<string, unknown> | undefined;
    if (row) resource = hydrateLocalResource(row, db);
  } else {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("resources")
        .select(
          `*,
          category:resource_categories(slug,name,group_type),
          branch:branches(code,name,short_name),
          semester:semesters(semester_number,name),
          subject:subjects(code,name),
          unit:units(unit_number,title)`
        )
        .eq("id", id)
        .eq("status", "approved")
        .maybeSingle();
      resource = (data as ResourceItem) ?? null;
    }
  }

  if (!resource) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: resource.title,
    description: resource.description || `${resource.subject?.name} study material`,
    educationalLevel: "Undergraduate B.Tech",
    learningResourceType: resource.category?.name || resource.resource_type,
    url: `${baseUrl}/resources/${resource.id}`,
    datePublished: resource.created_at,
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BackButton fallbackHref="/notes" />
            <StudyverseLogo href="/" />
          </div>
          <Link href="/notes">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" /> Notes Library
            </Button>
          </Link>
        </div>

        <Card className="p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <Badge>{resource.category?.name || resource.resource_type}</Badge>
              {resource.branch && <Badge variant="violet">{resource.branch.short_name}</Badge>}
              {resource.semester && <Badge variant="neutral">{resource.semester.name}</Badge>}
              {resource.exam_year && <Badge variant="success">{resource.exam_year}</Badge>}
            </div>
            <ShareMenu title={resource.title} path={`/resources/${resource.id}`} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{resource.title}</h1>
            <p className="mt-1 text-sm font-medium text-blue-500">
              {resource.subject?.code} — {resource.subject?.name}
              {resource.unit ? ` · Unit ${resource.unit.unit_number}: ${resource.unit.title}` : ""}
            </p>
          </div>

          {resource.description && (
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {resource.description}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 p-4 text-xs sm:grid-cols-4 dark:border-slate-800">
            <div>
              <span className="text-slate-500">File Size</span>
              <p className="mt-0.5 font-semibold">{formatBytes(resource.file_size_bytes)}</p>
            </div>
            <div>
              <span className="text-slate-500">Downloads</span>
              <p className="mt-0.5 font-semibold">{resource.download_count}</p>
            </div>
            <div>
              <span className="text-slate-500">Rating</span>
              <p className="mt-0.5 flex items-center gap-1 font-semibold">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {Number(resource.avg_rating || 0).toFixed(1)}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Published</span>
              <p className="mt-0.5 font-semibold">{formatDate(resource.created_at)}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link href={`/notes?q=${encodeURIComponent(resource.title)}`}>
              <Button>
                <FileText className="h-4 w-4" /> Preview & Download PDF
              </Button>
            </Link>
            <Link href="/register">
              <Button variant="outline">
                <Download className="h-4 w-4" /> Create Free Account to Bookmark
              </Button>
            </Link>
            <Link href="/ai-assistant">
              <Button variant="secondary">
                <BookOpen className="h-4 w-4" /> Summarize with AI
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
