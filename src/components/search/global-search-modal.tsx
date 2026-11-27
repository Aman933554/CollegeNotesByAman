"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  FileText,
  GraduationCap,
  History,
  Search,
  Sparkles,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import type { ResourceItem, Subject, Unit } from "@/types/database";

interface SearchResults {
  configured: boolean;
  resources: ResourceItem[];
  subjects: Subject[];
  units: Array<Unit & { subject?: { id: string; code: string; name: string } }>;
}

const SUGGESTED_QUERIES = [
  "Data Structures",
  "DBMS Normalization",
  "Operating Systems",
  "Machine Learning",
  "Computer Networks",
  "PYQ",
];

export function GlobalSearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const stored = window.localStorage.getItem("studyverse-recent-searches");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!query.trim()) {
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(query.trim())}&type=${filterType}`
        );
        if (res.ok) {
          const data: SearchResults = await res.json();
          setResults(data);
        }
      } finally {
        setLoading(false);
      }
    }, 240);

    return () => clearTimeout(timer);
  }, [query, filterType]);

  const activeResults = query.trim() ? results : null;

  const saveRecent = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter((t) => t !== clean)].slice(0, 5);
    setRecentSearches(next);
    try {
      window.localStorage.setItem("studyverse-recent-searches", JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const navigateTo = (href: string) => {
    saveRecent(query);
    onClose();
    router.push(href);
  };

  return (
    <Modal open={open} onClose={onClose} maxWidthClass="max-w-2xl">
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900/90">
          <Search className="h-5 w-5 text-blue-500" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, PYQ papers, assignments, syllabus, subjects..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
          />
          {loading && (
            <span className="text-xs text-blue-500 animate-pulse">Searching...</span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "All" },
            { id: "subjects", label: "Subjects" },
            { id: "syllabus", label: "Syllabus Units" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                filterType === tab.id
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {!query.trim() && (
          <div className="space-y-4">
            {recentSearches.length > 0 && (
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <History className="h-3.5 w-3.5" /> Recent Searches
                </p>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((term) => (
                    <button
                      key={term}
                      onClick={() => setQuery(term)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs hover:border-blue-500/50 dark:border-slate-700"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Sparkles className="h-3.5 w-3.5 text-violet-500" /> Popular B.Tech Queries
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_QUERIES.map((term) => (
                  <button
                    key={term}
                    onClick={() => setQuery(term)}
                    className="rounded-lg bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-500/20 dark:text-blue-300"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeResults && (
          <div className="max-h-96 space-y-4 overflow-y-auto pr-1">
            {!activeResults.configured && (
              <p className="rounded-xl bg-amber-500/10 p-3 text-xs text-amber-500">
                Connect Supabase in <code>.env.local</code> to search live database notes and PYQs.
              </p>
            )}

            {activeResults.subjects.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Subjects
                </p>
                <div className="space-y-1.5">
                  {activeResults.subjects.map((sub) => (
                    <button
                      key={sub.id}
                      onClick={() => navigateTo(`/syllabus?subjectId=${sub.id}`)}
                      className="flex w-full items-center justify-between rounded-xl p-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800/70"
                    >
                      <div className="flex items-center gap-2.5">
                        <GraduationCap className="h-4 w-4 text-violet-500" />
                        <div>
                          <p className="text-sm font-medium">{sub.name}</p>
                          <p className="text-xs text-slate-500">
                            {sub.code} · {sub.branch?.short_name} · {sub.semester?.name}
                          </p>
                        </div>
                      </div>
                      <Badge variant="violet">{sub.credits} Credits</Badge>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeResults.resources.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Resources (Notes, PYQs, Assignments)
                </p>
                <div className="space-y-1.5">
                  {activeResults.resources.map((res) => {
                    const targetRoute =
                      res.category?.group_type === "pyq"
                        ? `/pyqs?q=${encodeURIComponent(res.title)}`
                        : res.category?.group_type === "assignments"
                        ? `/assignments?q=${encodeURIComponent(res.title)}`
                        : res.category?.group_type === "practicals"
                        ? `/practicals?q=${encodeURIComponent(res.title)}`
                        : `/notes?q=${encodeURIComponent(res.title)}`;
                    return (
                      <button
                        key={res.id}
                        onClick={() => navigateTo(targetRoute)}
                        className="flex w-full items-center justify-between rounded-xl p-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800/70"
                      >
                        <div className="flex items-center gap-2.5">
                          <FileText className="h-4 w-4 text-blue-500" />
                          <div>
                            <p className="text-sm font-medium">{res.title}</p>
                            <p className="text-xs text-slate-500">
                              {res.subject?.code} · {res.semester?.name} · {res.category?.name}
                            </p>
                          </div>
                        </div>
                        <Badge>{res.download_count} downloads</Badge>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeResults.units.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Syllabus Units
                </p>
                <div className="space-y-1.5">
                  {activeResults.units.map((unit) => (
                    <button
                      key={unit.id}
                      onClick={() => navigateTo(`/syllabus?subjectId=${unit.subject_id}`)}
                      className="flex w-full items-center gap-2.5 rounded-xl p-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800/70"
                    >
                      <BookOpen className="h-4 w-4 text-emerald-500" />
                      <div>
                        <p className="text-sm font-medium">
                          Unit {unit.unit_number}: {unit.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {unit.subject?.code} — {unit.subject?.name}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeResults.configured &&
              activeResults.resources.length === 0 &&
              activeResults.subjects.length === 0 &&
              activeResults.units.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
                  <p className="text-sm font-medium">No matching resources found for &ldquo;{query}&rdquo;</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Try searching by subject code (e.g. BCS301, BAI501) or ask the{" "}
                    <Link
                      href={`/ai-assistant?q=${encodeURIComponent(query)}`}
                      onClick={onClose}
                      className="text-blue-500 underline"
                    >
                      AI Study Assistant
                    </Link>
                    .
                  </p>
                </div>
              )}
          </div>
        )}
      </div>
    </Modal>
  );
}
