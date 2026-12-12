"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Bookmark,
  BookmarkCheck,
  Download,
  Eye,
  FileQuestion,
  FileText,
  Filter,
  Plus,
  Search,
  Star,
  X,
} from "lucide-react";
import { useAcademicCatalog } from "@/hooks/use-academic-catalog";
import { useAuthProfile } from "@/hooks/use-auth-profile";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ResourceGridSkeleton } from "@/components/ui/skeleton";
import { SupabaseSetupBanner } from "@/components/setup/supabase-setup-banner";
import { PdfViewerModal } from "./pdf-viewer-modal";
import { UploadResourceModal } from "./upload-resource-modal";
import { AuthDownloadModal } from "./auth-download-modal";
import { ShareMenu } from "@/components/share/share-menu";
import { trackProductEvent } from "@/components/analytics/posthog-provider";
import { formatBytes, formatDate } from "@/lib/utils";
import type { ResourceGroupType, ResourceItem } from "@/types/database";

interface ResourceExplorerProps {
  groupType: ResourceGroupType;
  title: string;
  subtitle: string;
  showPyqFilters?: boolean;
  initialQuery?: string;
  initialSubjectId?: string;
  initialBranchId?: string;
  lockedCategorySlug?: string;
  hideUnitFilter?: boolean;
}

export function ResourceExplorer({
  groupType,
  title,
  subtitle,
  showPyqFilters = false,
  initialQuery = "",
  initialSubjectId = "",
  initialBranchId = "",
  lockedCategorySlug = "",
  hideUnitFilter = false,
}: ResourceExplorerProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { profile, authenticated } = useAuthProfile();
  const { data: catalog } = useAcademicCatalog();

  const [search, setSearch] = useState(initialQuery);
  const [debouncedSearch, setDebouncedSearch] = useState(initialQuery);
  const [branchId, setBranchId] = useState(initialBranchId);
  const [yearId, setYearId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [subjectId, setSubjectId] = useState(initialSubjectId);
  const [unitId, setUnitId] = useState("");
  const [categorySlug, setCategorySlug] = useState(lockedCategorySlug);
  const [university, setUniversity] = useState("");
  const [examYear, setExamYear] = useState("");
  const [examSession, setExamSession] = useState("");
  const [examType, setExamType] = useState("");
  const [sort, setSort] = useState<"recent" | "popular" | "rating">("recent");
  const [page, setPage] = useState(1);

  const [activeResource, setActiveResource] = useState<ResourceItem | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [authDownloadTitle, setAuthDownloadTitle] = useState<string | null>(null);

  const filteredSemesters = useMemo(() => {
    const sems = catalog?.semesters ?? [];
    return yearId ? sems.filter((s) => s.academic_year_id === yearId) : sems;
  }, [catalog?.semesters, yearId]);

  const filteredSubjects = useMemo(() => {
    const subs = catalog?.subjects ?? [];
    const allowedSemIds = yearId
      ? new Set(
          (catalog?.semesters ?? [])
            .filter((sem) => sem.academic_year_id === yearId)
            .map((sem) => sem.id)
        )
      : null;
    return subs.filter((s) => {
      if (branchId && s.branch_id !== branchId) return false;
      if (allowedSemIds && !allowedSemIds.has(s.semester_id)) return false;
      if (semesterId && s.semester_id !== semesterId) return false;
      return true;
    });
  }, [catalog?.subjects, catalog?.semesters, branchId, yearId, semesterId]);

  const selectedSubjectUnits = useMemo(() => {
    const sub = filteredSubjects.find((s) => s.id === subjectId);
    return [...(sub?.units ?? [])].sort((a, b) => a.unit_number - b.unit_number);
  }, [filteredSubjects, subjectId]);

  const groupCategories = useMemo(
    () => (catalog?.categories ?? []).filter((c) => c.group_type === groupType),
    [catalog?.categories, groupType]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const queryParams = new URLSearchParams({
    groupType,
    sort,
    page: String(page),
    pageSize: "12",
  });
  if (debouncedSearch.trim()) queryParams.set("q", debouncedSearch.trim());
  if (branchId) queryParams.set("branchId", branchId);
  if (yearId) queryParams.set("yearId", yearId);
  if (semesterId) queryParams.set("semesterId", semesterId);
  if (subjectId) queryParams.set("subjectId", subjectId);
  if (unitId) queryParams.set("unitId", unitId);
  if (categorySlug) queryParams.set("category", categorySlug);
  if (university) queryParams.set("university", university);
  if (examYear) queryParams.set("examYear", examYear);
  if (examSession) queryParams.set("examSession", examSession);
  if (examType) queryParams.set("examType", examType);

  const { data, isLoading, refetch } = useQuery<{
    configured: boolean;
    resources: ResourceItem[];
    total: number;
  }>({
    queryKey: ["resources", queryParams.toString()],
    queryFn: async () => {
      const res = await fetch(`/api/resources?${queryParams.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch resources");
      return res.json();
    },
  });

  const { data: bookmarksData } = useQuery<{
    bookmarks: Array<{ resource_id: string }>;
  }>({
    queryKey: ["bookmarks-ids"],
    queryFn: async () => {
      const res = await fetch("/api/bookmarks");
      if (!res.ok) return { bookmarks: [] };
      return res.json();
    },
    enabled: authenticated,
  });

  const { data: pyqAnalytics } = useQuery<{
    sufficientData: boolean;
    totalPapers: number;
    topTopics: Array<{ topic: string; count: number }>;
  }>({
    queryKey: ["pyq-analytics", branchId, subjectId],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (branchId) p.set("branchId", branchId);
      if (subjectId) p.set("subjectId", subjectId);
      const res = await fetch(`/api/pyqs/analytics?${p.toString()}`);
      return res.json();
    },
    enabled: showPyqFilters,
  });

  const bookmarkedIds = useMemo(
    () => new Set((bookmarksData?.bookmarks ?? []).map((b) => b.resource_id)),
    [bookmarksData]
  );

  const handleToggleBookmark = async (resourceId: string, resourceTitle?: string) => {
    if (!authenticated) {
      setAuthDownloadTitle(resourceTitle || "Sign in to bookmark study materials");
      return;
    }

    const isSaved = bookmarkedIds.has(resourceId);
    const res = await fetch(
      isSaved ? `/api/bookmarks?resourceId=${resourceId}` : "/api/bookmarks",
      {
        method: isSaved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: isSaved ? undefined : JSON.stringify({ resourceId }),
      }
    );

    if (res.ok) {
      trackProductEvent("bookmark_toggled", { action: isSaved ? "removed" : "added", groupType });
      queryClient.invalidateQueries({ queryKey: ["bookmarks-ids"] });
      queryClient.invalidateQueries({ queryKey: ["bookmarks-page"] });
      queryClient.invalidateQueries({ queryKey: ["student-dashboard"] });
      toast({
        title: isSaved ? "Removed from Bookmarks" : "Saved to Bookmarks",
        variant: "success",
      });
    } else {
      const errJson = await res.json().catch(() => ({}));
      toast({
        title: "Could not update bookmark",
        description: errJson.error || "Please try again.",
        variant: "error",
      });
    }
  };

  const handleDownload = async (resource: ResourceItem) => {
    if (!authenticated) {
      setAuthDownloadTitle(resource.title);
      return;
    }

    const res = await fetch(`/api/resources/${resource.id}/download`, {
      method: "POST",
    });
    const json = await res.json();
    if (res.status === 401 || json.requiresAuth) {
      setAuthDownloadTitle(resource.title);
      return;
    }
    if (!res.ok || !json.downloadUrl) {
      toast({
        title: "Download unavailable",
        description: json.error || "Check Supabase Storage configuration.",
        variant: "error",
      });
      return;
    }

    const link = document.createElement("a");
    link.href = json.downloadUrl;
    link.download = json.fileName || resource.file_name;
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    link.remove();

    toast({ title: `Downloading ${resource.file_name}`, variant: "success" });
    trackProductEvent("resource_downloaded", {
      groupType,
      resourceType: resource.resource_type,
      subjectCode: resource.subject?.code || "unknown",
    });
    queryClient.invalidateQueries({ queryKey: ["downloads-history"] });
    refetch();
  };

  const canUpload = profile?.role === "contributor" || profile?.role === "admin";
  const resources = data?.resources ?? [];
  const total = data?.total ?? 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canUpload && (
            <Button onClick={() => setUploadOpen(true)}>
              <Plus className="h-4 w-4" />
              Upload {groupType === "pyq" ? "PYQ Paper" : "Resource"}
            </Button>
          )}
        </div>
      </div>

      {data && !data.configured && <SupabaseSetupBanner />}

      {/* Filter Bar */}
      <Card className="relative z-30 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setDebouncedSearch(search);
                  setPage(1);
                }
              }}
              placeholder="Search subject, code, year, sem, unit (e.g. COA, 2nd year, sem 5)..."
              className="pl-9 pr-9"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearch("");
                  setDebouncedSearch("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <Select
            value={branchId}
            onChange={(e) => {
              setBranchId(e.target.value);
              setSubjectId("");
              setUnitId("");
              setPage(1);
            }}
          >
            <option value="">All Branches (CSE / AI&ML)</option>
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
              setSubjectId("");
              setUnitId("");
              setPage(1);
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
            onChange={(e) => {
              setSemesterId(e.target.value);
              setSubjectId("");
              setUnitId("");
              setPage(1);
            }}
          >
            <option value="">All Semesters (1–8)</option>
            {filteredSemesters.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              setUnitId("");
              setPage(1);
            }}
          >
            <option value="">All Subjects</option>
            {filteredSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.short_name || s.name}
              </option>
            ))}
          </Select>

          {!lockedCategorySlug && groupCategories.length > 1 && (
            <Select
              value={categorySlug}
              onChange={(e) => {
                setCategorySlug(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Sub-Categories</option>
              {groupCategories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}

          {showPyqFilters && (
            <>
              <Input
                value={university}
                onChange={(e) => {
                  setUniversity(e.target.value);
                  setPage(1);
                }}
                placeholder="University (e.g. AKTU)"
              />
              <Input
                type="number"
                value={examYear}
                onChange={(e) => {
                  setExamYear(e.target.value);
                  setPage(1);
                }}
                placeholder="Exam Year (e.g. 2024)"
              />
              <div className="grid grid-cols-2 gap-2">
                <Select
                  value={examSession}
                  onChange={(e) => {
                    setExamSession(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Odd/Even</option>
                  <option value="odd">Odd Sem</option>
                  <option value="even">Even Sem</option>
                </Select>
                <Select
                  value={examType}
                  onChange={(e) => {
                    setExamType(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Exam Type</option>
                  <option value="end-sem">End-Sem</option>
                  <option value="mid-sem">Mid-Sem</option>
                </Select>
              </div>
            </>
          )}

          <Select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as "recent" | "popular" | "rating");
              setPage(1);
            }}
          >
            <option value="recent">Sort: Recently Uploaded</option>
            <option value="popular">Sort: Most Downloaded</option>
            <option value="rating">Sort: Highest Rated</option>
          </Select>

          <Button
            variant="ghost"
            onClick={() => {
              setSearch("");
              setBranchId("");
              setYearId("");
              setSemesterId("");
              setSubjectId("");
              setUnitId("");
              setCategorySlug(lockedCategorySlug);
              setUniversity("");
              setExamYear("");
              setExamSession("");
              setExamType("");
              setSort("recent");
              setPage(1);
            }}
          >
            <Filter className="h-4 w-4" /> Reset Filters
          </Button>
        </div>

        {!hideUnitFilter && selectedSubjectUnits.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-800/80">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Units:
            </span>
            <button
              type="button"
              onClick={() => {
                setUnitId("");
                setPage(1);
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                unitId === ""
                  ? "bg-blue-600 text-white"
                  : "bg-slate-200/70 text-slate-700 hover:bg-slate-300/70 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              All Units ({selectedSubjectUnits.length})
            </button>
            {selectedSubjectUnits.map((u) => (
              <button
                key={u.id}
                type="button"
                title={u.title}
                onClick={() => {
                  setUnitId(u.id);
                  setPage(1);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  unitId === u.id
                    ? "bg-blue-600 text-white"
                    : "bg-slate-200/70 text-slate-700 hover:bg-slate-300/70 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                Unit {u.unit_number}
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* PYQ Topic Frequency Analytics (Only displayed when sufficient data exists) */}
      {showPyqFilters && pyqAnalytics?.sufficientData && (
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-blue-500" />
              <h2 className="text-sm font-semibold">
                PYQ Most Frequently Appearing Topics ({pyqAnalytics.totalPapers} Papers Analyzed)
              </h2>
            </div>
            <Badge variant="violet">Data-Backed Insights</Badge>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {pyqAnalytics.topTopics.map((item) => (
              <div
                key={item.topic}
                className="rounded-xl border border-slate-200 bg-slate-100/60 p-3 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <p className="truncate text-xs font-semibold">{item.topic}</p>
                <p className="mt-1 text-[11px] text-blue-500">
                  Appears in {item.count} paper{item.count > 1 ? "s" : ""}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Results Grid */}
      {isLoading ? (
        <ResourceGridSkeleton count={6} />
      ) : resources.length === 0 ? (
        <EmptyState
          icon={showPyqFilters ? FileQuestion : FileText}
          title={`No ${title.toLowerCase()} found`}
          description="Try clearing your filters or upload verified study materials from the Contributor/Admin dashboard."
        />
      ) : (
        <>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Showing {resources.length} of {total} verified resources</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {resources.map((item) => {
              const isBookmarked = bookmarkedIds.has(item.id);
              return (
                <Card
                  key={item.id}
                  className="flex flex-col justify-between p-5 hover:border-blue-500/40"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge>{item.category?.name || item.resource_type}</Badge>
                        {item.unit && (
                          <Badge variant="success">Unit {item.unit.unit_number}</Badge>
                        )}
                        {item.semester && <Badge variant="violet">{item.semester.name}</Badge>}
                        {item.exam_year && <Badge variant="neutral">{item.exam_year}</Badge>}
                      </div>
                      <div className="flex items-center gap-1">
                        <ShareMenu title={item.title} path={`/resources/${item.id}`} compact />
                        <button
                          onClick={() => handleToggleBookmark(item.id, item.title)}
                          aria-label="Bookmark resource"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-blue-500 dark:hover:bg-slate-800"
                        >
                          {isBookmarked ? (
                            <BookmarkCheck className="h-4 w-4 text-blue-500" />
                          ) : (
                            <Bookmark className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <h3 className="mt-3 line-clamp-2 text-base font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-blue-600 dark:text-blue-400">
                      {item.subject?.code} · {item.subject?.name}
                      {item.unit ? ` · Unit ${item.unit.unit_number}` : ""}
                    </p>
                    {item.description && (
                      <p className="mt-2 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 space-y-3 border-t border-slate-200/70 pt-3 dark:border-slate-800/80">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{formatBytes(item.file_size_bytes)} · {formatDate(item.created_at)}</span>
                      <span className="flex items-center gap-2">
                        <span className="flex items-center gap-0.5 text-amber-400">
                          <Star className="h-3.5 w-3.5 fill-amber-400" />
                          {Number(item.avg_rating || 0).toFixed(1)}
                        </span>
                        <span>{item.download_count} dl</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setActiveResource(item)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview PDF
                      </Button>
                      <Button size="sm" onClick={() => handleDownload(item)}>
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {total > 12 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="text-xs font-medium">
                Page {page} of {Math.ceil(total / 12)}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= Math.ceil(total / 12)}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}

      <PdfViewerModal
        resource={activeResource}
        open={Boolean(activeResource)}
        onClose={() => setActiveResource(null)}
        onDownload={handleDownload}
        onSelectResource={(rel) => setActiveResource(rel)}
        onRequireAuth={(resTitle) => setAuthDownloadTitle(resTitle)}
        onResourceUpdated={() => refetch()}
      />

      <UploadResourceModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        defaultGroupType={groupType}
        onUploaded={() => refetch()}
      />

      <AuthDownloadModal
        open={Boolean(authDownloadTitle)}
        onClose={() => setAuthDownloadTitle(null)}
        resourceTitle={authDownloadTitle}
      />
    </div>
  );
}
