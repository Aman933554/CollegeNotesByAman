"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bookmark,
  BookOpen,
  Bot,
  ChevronDown,
  Download,
  FileDown,
  GraduationCap,
  ListChecks,
} from "lucide-react";
import { buildSyllabusPdfBlob, triggerBlobDownload } from "@/lib/syllabus-pdf";
import type { ResourceItem, Subject, Unit } from "@/types/database";
import { useAcademicCatalog } from "@/hooks/use-academic-catalog";
import { useAuthProfile } from "@/hooks/use-auth-profile";
import { useToast } from "@/components/providers/toast-provider";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ShareMenu } from "@/components/share/share-menu";
import { AuthDownloadModal } from "@/components/resources/auth-download-modal";

function SyllabusExplorerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSubjectId = searchParams.get("subjectId");
  const paramBranchId = searchParams.get("branchId") || "";
  const paramBranchCode = searchParams.get("branch") || "";
  const paramYearId = searchParams.get("yearId") || "";
  const paramYearNum = searchParams.get("year") || "";
  const paramSemesterId = searchParams.get("semesterId") || "";
  const paramSemesterNum = searchParams.get("semester") || "";
  const paramQuery = searchParams.get("q") || "";

  const { data: catalog, isLoading } = useAcademicCatalog();
  const { authenticated } = useAuthProfile();
  const { toast } = useToast();
  const [downloadingSubjectId, setDownloadingSubjectId] = useState<string | null>(null);
  const [authDownloadTitle, setAuthDownloadTitle] = useState<string | null>(null);

  const [branchOverride, setBranchOverride] = useState<string | null>(null);
  const [yearOverride, setYearOverride] = useState<string | null>(null);
  const [semesterOverride, setSemesterOverride] = useState<string | null>(null);
  const [searchText, setSearchText] = useState(paramQuery);
  const [expandedSubject, setExpandedSubject] = useState<string | null>(
    initialSubjectId
  );

  const branchId =
    branchOverride !== null
      ? branchOverride
      : paramBranchId ||
        (paramBranchCode
          ? catalog?.branches.find((b) => b.code.toUpperCase() === paramBranchCode.toUpperCase())?.id || ""
          : "");

  const yearId =
    yearOverride !== null
      ? yearOverride
      : paramYearId ||
        (paramYearNum
          ? catalog?.academicYears.find((y) => y.year_number === Number(paramYearNum))?.id || ""
          : "");

  const semesterId =
    semesterOverride !== null
      ? semesterOverride
      : paramSemesterId ||
        (paramSemesterNum
          ? catalog?.semesters.find((s) => s.semester_number === Number(paramSemesterNum))?.id || ""
          : "");

  const setBranchId = (val: string) => setBranchOverride(val);
  const setYearId = (val: string) => setYearOverride(val);
  const setSemesterId = (val: string) => setSemesterOverride(val);

  const filteredSemesters = useMemo(() => {
    const sems = catalog?.semesters ?? [];
    return yearId ? sems.filter((s) => s.academic_year_id === yearId) : sems;
  }, [catalog?.semesters, yearId]);

  const filteredSubjects = useMemo(() => {
    const subs = catalog?.subjects ?? [];
    const qLower = searchText.trim().toLowerCase();
    return subs.filter((s) => {
      if (branchId && s.branch_id !== branchId) return false;
      if (semesterId && s.semester_id !== semesterId) return false;
      if (yearId && s.semester?.academic_year_id !== yearId) return false;
      if (qLower) {
        const matchesMeta =
          s.name.toLowerCase().includes(qLower) ||
          s.code.toLowerCase().includes(qLower) ||
          (s.short_name || "").toLowerCase().includes(qLower) ||
          (s.description || "").toLowerCase().includes(qLower);
        const matchesUnits = (s.units ?? []).some(
          (u) =>
            u.title.toLowerCase().includes(qLower) ||
            (u.topics ?? []).some((t) => t.toLowerCase().includes(qLower))
        );
        if (!matchesMeta && !matchesUnits) return false;
      }
      return true;
    });
  }, [catalog?.subjects, branchId, semesterId, yearId, searchText]);

  const handleBookmarkSubject = async (subjectId: string) => {
    if (!authenticated) {
      toast({
        title: "Login required",
        description: "Sign in to bookmark subjects to your dashboard.",
        variant: "info",
      });
      return;
    }

    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subjectId }),
    });
    if (res.ok) {
      toast({ title: "Subject bookmarked!", variant: "success" });
    }
  };

  const handleDownloadSyllabusPdf = (sub: Subject, unit?: Unit) => {
    if (!authenticated) {
      setAuthDownloadTitle(
        unit
          ? `${sub.code} Unit ${unit.unit_number} Syllabus`
          : `${sub.code} — ${sub.name} Syllabus`
      );
      return;
    }
    if (!unit && sub.syllabus_pdf_url) {
      window.open(sub.syllabus_pdf_url, "_blank", "noopener,noreferrer");
      return;
    }
    const blob = buildSyllabusPdfBlob(sub, unit);
    const filename = unit
      ? `${sub.code}_Unit_${unit.unit_number}_Syllabus.pdf`
      : `${sub.code}_${sub.short_name || "Syllabus"}.pdf`;
    triggerBlobDownload(blob, filename.replace(/\s+/g, "_"));
    toast({ title: `Downloaded ${filename}`, variant: "success" });
  };

  const handleDownloadSubjectNotes = async (sub: Subject) => {
    if (!authenticated) {
      setAuthDownloadTitle(`${sub.code} — ${sub.name} Notes`);
      return;
    }
    setDownloadingSubjectId(sub.id);
    try {
      const res = await fetch(
        `/api/resources?groupType=notes&subjectId=${encodeURIComponent(sub.id)}&sort=popular&pageSize=1`
      );
      if (res.ok) {
        const json: { configured: boolean; resources: ResourceItem[] } = await res.json();
        const topNote = json.resources?.[0];
        if (topNote) {
          const dlRes = await fetch(`/api/resources/${topNote.id}/download`, {
            method: "POST",
          });
          const dlJson = await dlRes.json();
          if (dlRes.status === 401 || dlJson.requiresAuth) {
            setAuthDownloadTitle(topNote.title);
            return;
          }
          if (dlRes.ok && dlJson.downloadUrl) {
            const a = document.createElement("a");
            a.href = dlJson.downloadUrl;
            a.download = dlJson.fileName || topNote.file_name;
            a.target = "_blank";
            document.body.appendChild(a);
            a.click();
            a.remove();
            toast({ title: `Downloading ${topNote.title}`, variant: "success" });
            return;
          }
        }
      }
      toast({
        title: `Opening ${sub.code} Notes Library`,
        description: "Browse or upload notes for this subject here.",
        variant: "info",
      });
      router.push(`/notes?subjectId=${encodeURIComponent(sub.id)}&q=${encodeURIComponent(sub.code)}`);
    } finally {
      setDownloadingSubjectId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Syllabus Explorer
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Complete B.Tech CSE & CSE (AI & ML) subjects, codes, credits, and unit-wise topics.
          </p>
        </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="violet">AKTU Revised 1st–4th Year</Badge>
            <Link href="/ai-assistant">
              <Button>
                <Bot className="h-4 w-4" /> Prepare with AI
              </Button>
            </Link>
          </div>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Filter subject, code (BCS301), or topic..."
            className="flex h-10 w-full rounded-xl border border-slate-300 bg-white/85 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-100"
          />
          <Select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
          >
            <option value="">All Branches</option>
            {(catalog?.branches ?? []).map((b) => (
              <option key={b.id} value={b.id}>
                {b.short_name}
              </option>
            ))}
          </Select>

          <Select
            value={yearId}
            onChange={(e) => {
              setYearId(e.target.value);
              setSemesterId("");
            }}
          >
            <option value="">All Years (1st–4th)</option>
            {(catalog?.academicYears ?? []).map((y) => (
              <option key={y.id} value={y.id}>
                {y.name}
              </option>
            ))}
          </Select>

          <Select
            value={semesterId}
            onChange={(e) => setSemesterId(e.target.value)}
          >
            <option value="">All Semesters (1–8)</option>
            {filteredSemesters.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : filteredSubjects.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No subjects found"
          description="Adjust your branch/year/semester filters or run the seed migration in Supabase."
        />
      ) : (
        <div className="space-y-3">
          {filteredSubjects.map((sub) => {
            const isOpen = expandedSubject === sub.id;
            const units = [...(sub.units ?? [])].sort(
              (a, b) => a.unit_number - b.unit_number
            );
            return (
              <Card key={sub.id} className="overflow-hidden">
                <div className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge>{sub.code}</Badge>
                      <Badge variant="violet">{sub.branch?.short_name}</Badge>
                      <Badge variant="neutral">{sub.semester?.name}</Badge>
                      <span className="text-xs text-slate-500">
                        {sub.credits} Credits · {sub.university}
                      </span>
                    </div>
                    <h3 className="text-base font-bold">{sub.name}</h3>
                    {sub.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {sub.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <ShareMenu
                      title={`${sub.code} — ${sub.name} Syllabus`}
                      path={`/syllabus?subjectId=${sub.id}`}
                      compact
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleBookmarkSubject(sub.id)}
                    >
                      <Bookmark className="h-4 w-4" /> Save
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDownloadSyllabusPdf(sub)}
                      title="Download AKTU Syllabus PDF"
                    >
                      <FileDown className="h-4 w-4" /> Syllabus PDF
                    </Button>
                    <Button
                      size="sm"
                      disabled={downloadingSubjectId === sub.id}
                      onClick={() => handleDownloadSubjectNotes(sub)}
                    >
                      <Download className="h-4 w-4" />
                      {downloadingSubjectId === sub.id ? "Checking..." : "Download Notes"}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setExpandedSubject(isOpen ? null : sub.id)
                      }
                    >
                      <span>{units.length} Units</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </Button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-slate-200/70 bg-slate-100/50 p-5 dark:border-slate-800 dark:bg-slate-950/40">
                    {units.length > 0 ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        {units.map((u) => (
                          <div
                            key={u.id}
                            className="rounded-xl border border-slate-200/80 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-900/70"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-blue-500">
                                UNIT {u.unit_number}
                              </span>
                              {u.lecture_hours && (
                                <span className="text-[11px] text-slate-500">
                                  {u.lecture_hours} Lectures
                                </span>
                              )}
                            </div>
                            <h4 className="mt-1 text-sm font-semibold">{u.title}</h4>
                            {u.topics?.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {u.topics.map((topic) => (
                                  <span
                                    key={topic}
                                    className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                  >
                                    {topic}
                                  </span>
                                ))}
                              </div>
                            )}
                            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-2.5 dark:border-slate-800">
                              <Link
                                href={`/notes?subjectId=${encodeURIComponent(sub.id)}&q=${encodeURIComponent(u.title)}`}
                              >
                                <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11px]">
                                  <Download className="h-3 w-3" /> Unit Notes
                                </Button>
                              </Link>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2.5 text-[11px]"
                                onClick={() => handleDownloadSyllabusPdf(sub, u)}
                              >
                                <FileDown className="h-3 w-3" /> Unit PDF
                              </Button>
                              <Link
                                href={`/ai-assistant?q=${encodeURIComponent(
                                  `Generate detailed exam-ready study notes for ${sub.code} ${sub.name} - Unit ${u.unit_number}: ${u.title} (${(u.topics ?? []).join(", ")})`
                                )}`}
                              >
                                <Button size="sm" variant="ghost" className="h-7 px-2.5 text-[11px] text-violet-400">
                                  <Bot className="h-3 w-3" /> AI Notes
                                </Button>
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="flex items-center gap-2">
                          <GraduationCap className="h-4 w-4" /> Unit-wise breakdown can be added by Admins in the Admin Console.
                        </span>
                        <Link href={`/notes`} className="flex items-center gap-1 text-blue-500 hover:underline">
                          <BookOpen className="h-3.5 w-3.5" /> Browse Notes
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
      <AuthDownloadModal
        open={Boolean(authDownloadTitle)}
        onClose={() => setAuthDownloadTitle(null)}
        resourceTitle={authDownloadTitle}
      />
    </div>
  );
}

export default function SyllabusPage() {
  return (
    <Suspense>
      <SyllabusExplorerContent />
    </Suspense>
  );
}
