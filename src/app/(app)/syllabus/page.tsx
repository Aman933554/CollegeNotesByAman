"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ChevronDown,
  FileDown,
  GraduationCap,
  ListChecks,
} from "lucide-react";
import { buildYearSyllabusPdfBlob, triggerBlobDownload } from "@/lib/syllabus-pdf";
import type { Subject } from "@/types/database";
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
  const searchParams = useSearchParams();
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
  const [authDownloadTitle, setAuthDownloadTitle] = useState<string | null>(null);

  const [branchOverride, setBranchOverride] = useState<string | null>(null);
  const [yearOverride, setYearOverride] = useState<string | null>(null);
  const [semesterOverride, setSemesterOverride] = useState<string | null>(null);
  const [searchText, setSearchText] = useState(paramQuery);
  const [expandedYear, setExpandedYear] = useState<string | null>(null);
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);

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

  const selectedBranchLabel = useMemo(() => {
    if (!branchId) return "CSE & CSE (AI & ML)";
    return catalog?.branches.find((b) => b.id === branchId)?.short_name || "B.Tech";
  }, [catalog?.branches, branchId]);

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

  // Group subjects year-wise (1st Year -> 4th Year)
  const subjectsByYear = useMemo(() => {
    const years = [...(catalog?.academicYears ?? [])].sort(
      (a, b) => a.year_number - b.year_number
    );
    const groups: Array<{
      yearId: string;
      yearName: string;
      yearNumber: number;
      semestersLabel: string;
      subjects: Subject[];
    }> = [];

    for (const y of years) {
      const yearSubs = filteredSubjects
        .filter((s) => s.semester?.academic_year_id === y.id)
        .sort(
          (a, b) =>
            (a.semester?.semester_number ?? 0) - (b.semester?.semester_number ?? 0) ||
            a.code.localeCompare(b.code)
        );
      if (yearSubs.length > 0) {
        const semNums = Array.from(
          new Set(yearSubs.map((s) => s.semester?.semester_number).filter(Boolean))
        ).sort((a, b) => Number(a) - Number(b));
        const semestersLabel =
          semNums.length > 0
            ? `Semester ${semNums.join(" & ")}`
            : `Semesters ${y.year_number * 2 - 1} & ${y.year_number * 2}`;

        groups.push({
          yearId: y.id,
          yearName: y.name,
          yearNumber: y.year_number,
          semestersLabel,
          subjects: yearSubs,
        });
      }
    }

    return groups;
  }, [catalog?.academicYears, filteredSubjects]);

  const isAimlSelected = selectedBranchLabel.toLowerCase().includes("ai");
  const cardBranchTag = isAimlSelected ? "CSE (AI & ML)" : "CSE";
  const cardBranchSubtitle = isAimlSelected ? "CSE (AI & ML)" : "B.Tech CSE";

  const ORIGINAL_CSE_YEAR_SYLLABUS_PDFS: Record<
    number,
    { url: string; filename: string }
  > = {
    1: {
      url: "/pdfs/syllabus/aktu-1st-year-cse-syllabus-2026-27.pdf",
      filename: "AKTU_1st_Year_CSE_Official_Syllabus_2026-27.pdf",
    },
    2: {
      url: "/pdfs/syllabus/aktu-2nd-year-cse-syllabus-2023-24.pdf",
      filename: "AKTU_2nd_Year_CSE_Official_Syllabus_2023-24.pdf",
    },
    3: {
      url: "/pdfs/syllabus/aktu-3rd-year-cse-syllabus-2024-25.pdf",
      filename: "AKTU_3rd_Year_CSE_Official_Syllabus_2024-25.pdf",
    },
    4: {
      url: "/pdfs/syllabus/aktu-4th-year-cse-syllabus-2025-26.pdf",
      filename: "AKTU_4th_Year_CSE_Official_Syllabus_2025-26.pdf",
    },
  };

  const ORIGINAL_AIML_YEAR_SYLLABUS_PDFS: Record<
    number,
    { url: string; filename: string }
  > = {
    1: {
      url: "/pdfs/syllabus/aktu-1st-year-cse-syllabus-2026-27.pdf",
      filename: "AKTU_1st_Year_CSE_AIML_Official_Syllabus_2026-27.pdf",
    },
    2: {
      url: "/pdfs/syllabus/aktu-2nd-year-cse-syllabus-2023-24.pdf",
      filename: "AKTU_2nd_Year_CSE_AIML_Official_Syllabus_2023-24.pdf",
    },
    3: {
      url: "/pdfs/syllabus/aktu-3rd-year-cse-aiml-syllabus-2024-25.pdf",
      filename: "AKTU_3rd_Year_CSE_AIML_Official_Syllabus_2024-25.pdf",
    },
    4: {
      url: "/pdfs/syllabus/aktu-4th-year-cse-aiml-syllabus-2025-26.pdf",
      filename: "AKTU_4th_Year_CSE_AIML_Official_Syllabus_2025-26.pdf",
    },
  };

  const activeOriginalPdfMap = isAimlSelected
    ? ORIGINAL_AIML_YEAR_SYLLABUS_PDFS
    : ORIGINAL_CSE_YEAR_SYLLABUS_PDFS;

  const handleDownloadYearPdf = (group: {
    yearNumber: number;
    yearName: string;
    subjects: Subject[];
  }) => {
    if (!authenticated) {
      setAuthDownloadTitle(`AKTU ${group.yearName} Complete Syllabus PDF`);
      return;
    }

    const originalPdf = activeOriginalPdfMap[group.yearNumber];
    if (originalPdf) {
      const link = document.createElement("a");
      link.href = originalPdf.url;
      link.download = originalPdf.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast({
        title: `Downloading Official AKTU ${group.yearName} ${cardBranchTag} Syllabus PDF`,
        variant: "success",
      });
      return;
    }

    const blob = buildYearSyllabusPdfBlob(
      group.yearName,
      selectedBranchLabel,
      group.subjects
    );
    const filename = `AKTU_${group.yearName}_${selectedBranchLabel}_Syllabus.pdf`
      .replace(/[^a-zA-Z0-9._-]+/g, "_");
    triggerBlobDownload(blob, filename);
    toast({
      title: `Downloaded ${group.yearName} Complete Syllabus PDF`,
      variant: "success",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            AKTU Syllabus Explorer
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Download complete year-wise B.Tech syllabus PDFs (1st to 4th Year) in a single click.
          </p>
        </div>
        <Badge variant="violet" className="self-start sm:self-auto">
          AKTU Revised 1st–4th Year
        </Badge>
      </div>

      {/* Quick Year Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setYearId("");
            setSemesterId("");
          }}
          className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
            yearId === ""
              ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-sm"
              : "border border-slate-200 bg-white/70 text-slate-600 hover:border-blue-500/40 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300"
          }`}
        >
          All Years
        </button>
        {(catalog?.academicYears ?? [])
          .slice()
          .sort((a, b) => a.year_number - b.year_number)
          .map((y) => (
            <button
              key={y.id}
              type="button"
              onClick={() => {
                setYearId(y.id);
                setSemesterId("");
              }}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                yearId === y.id
                  ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-sm"
                  : "border border-slate-200 bg-white/70 text-slate-600 hover:border-blue-500/40 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300"
              }`}
            >
              {y.name}
            </button>
          ))}
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
        </div>
      </Card>

      {isLoading ? (
        <div className="grid gap-5 md:grid-cols-2">
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-52 w-full" />
        </div>
      ) : subjectsByYear.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No syllabus found"
          description="Adjust your branch, year, or semester filters to view the syllabus."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {subjectsByYear.map((group) => {
            const isYearOpen = expandedYear === group.yearId;
            return (
              <Card
                key={group.yearId}
                className={`flex flex-col justify-between overflow-hidden border border-slate-200/80 dark:border-slate-800 ${
                  isYearOpen ? "md:col-span-2" : ""
                }`}
              >
                <div className="space-y-4 p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/15 to-violet-600/20 text-blue-500 ring-1 ring-blue-500/25">
                        <GraduationCap className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-xl font-bold tracking-tight">
                            {group.yearName} {cardBranchTag} Syllabus
                          </h2>
                          <Badge variant="violet">{group.semestersLabel}</Badge>
                          {activeOriginalPdfMap[group.yearNumber] && (
                            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-500">
                              Official AKTU {cardBranchTag} PDF
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                          {cardBranchSubtitle} · {group.subjects.length} Subjects Included
                        </p>
                      </div>
                    </div>

                    <ShareMenu
                      title={`AKTU ${group.yearName} Complete Syllabus`}
                      path={`/syllabus?year=${group.yearNumber}`}
                      compact
                    />
                  </div>

                  {/* Compact preview of included subjects */}
                  <div className="flex flex-wrap gap-1.5">
                    {group.subjects.slice(0, 8).map((s) => (
                      <span
                        key={s.id}
                        className="rounded-lg border border-slate-200/80 bg-slate-100/70 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300"
                      >
                        {s.code} · {s.short_name || s.name}
                      </span>
                    ))}
                    {group.subjects.length > 8 && (
                      <span className="rounded-lg bg-blue-500/10 px-2 py-0.5 text-[11px] font-semibold text-blue-500">
                        +{group.subjects.length - 8} more
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <Button
                      onClick={() => handleDownloadYearPdf(group)}
                      className="flex-1 sm:flex-none"
                    >
                      <FileDown className="h-4 w-4" />
                      Download {group.yearName} {cardBranchTag} Syllabus PDF
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() =>
                        setExpandedYear(isYearOpen ? null : group.yearId)
                      }
                    >
                      <span>{isYearOpen ? "Hide Subjects" : "View Subjects"}</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          isYearOpen ? "rotate-180" : ""
                        }`}
                      />
                    </Button>
                  </div>
                </div>

                {isYearOpen && (
                  <div className="space-y-2.5 border-t border-slate-200/70 bg-slate-100/50 p-5 dark:border-slate-800 dark:bg-slate-950/40">
                    {group.subjects.map((sub) => {
                      const isSubOpen = expandedSubject === sub.id;
                      const units = [...(sub.units ?? [])].sort(
                        (a, b) => a.unit_number - b.unit_number
                      );
                      return (
                        <div
                          key={sub.id}
                          className="overflow-hidden rounded-xl border border-slate-200/80 bg-white/85 dark:border-slate-800 dark:bg-slate-900/75"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSubject(isSubOpen ? null : sub.id)
                            }
                            className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge>{sub.code}</Badge>
                                <Badge variant="violet">{sub.branch?.short_name}</Badge>
                                <Badge variant="neutral">{sub.semester?.name}</Badge>
                                <span className="text-xs text-slate-500">
                                  {sub.credits} Credits
                                </span>
                              </div>
                              <h3 className="text-sm font-bold">{sub.name}</h3>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-500">
                              <span>{units.length} Units</span>
                              <ChevronDown
                                className={`h-4 w-4 transition-transform ${
                                  isSubOpen ? "rotate-180" : ""
                                }`}
                              />
                            </div>
                          </button>

                          {isSubOpen && (
                            <div className="border-t border-slate-200/70 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                              {units.length > 0 ? (
                                <div className="grid gap-3 md:grid-cols-2">
                                  {units.map((u) => (
                                    <div
                                      key={u.id}
                                      className="rounded-xl border border-slate-200/80 bg-white/90 p-3.5 dark:border-slate-800 dark:bg-slate-900/80"
                                    >
                                      <span className="text-[11px] font-bold text-blue-500">
                                        UNIT {u.unit_number}
                                      </span>
                                      <h4 className="mt-0.5 text-xs font-semibold">
                                        {u.title}
                                      </h4>
                                      {u.topics?.length > 0 && (
                                        <div className="mt-2 flex flex-wrap gap-1">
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
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-xs text-slate-500">
                                  Unit-wise topics included in the full year PDF.
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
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
