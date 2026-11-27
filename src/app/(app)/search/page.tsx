"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookOpen, FileText, GraduationCap, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SupabaseSetupBanner } from "@/components/setup/supabase-setup-banner";
import type { ResourceItem, Subject, Unit } from "@/types/database";

interface SearchResponse {
  configured: boolean;
  resources: ResourceItem[];
  subjects: Subject[];
  units: Array<Unit & { subject?: { id: string; code: string; name: string } }>;
}

function SearchPageContent() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [filterType, setFilterType] = useState("all");
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);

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
          setResults(await res.json());
        }
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, filterType]);

  const activeResults = query.trim() ? results : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Global Search</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Search across Notes, PYQs, Assignments, Practicals, Subjects, and Syllabus Units.
        </p>
      </div>

      <Card className="p-4 space-y-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-blue-500" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by subject code (BCS301), topic (Normalization), or title..."
            className="pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: "all", label: "All Results" },
            { id: "subjects", label: "Subjects" },
            { id: "syllabus", label: "Syllabus Units" },
          ].map((t) => (
            <Button
              key={t.id}
              size="sm"
              variant={filterType === t.id ? "default" : "outline"}
              onClick={() => setFilterType(t.id)}
            >
              {t.label}
            </Button>
          ))}
        </div>
      </Card>

      {activeResults && !activeResults.configured && <SupabaseSetupBanner />}
      {loading && <p className="text-xs text-blue-500 animate-pulse">Searching...</p>}

      {activeResults && (
        <div className="space-y-6">
          {activeResults.subjects.length > 0 && (
            <Card className="p-5 space-y-3">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <GraduationCap className="h-4 w-4 text-violet-500" /> Matching Subjects
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {activeResults.subjects.map((sub) => (
                  <Link
                    key={sub.id}
                    href={`/syllabus?subjectId=${sub.id}`}
                    className="rounded-xl border border-slate-200/80 p-3 hover:border-blue-500/40 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between">
                      <Badge>{sub.code}</Badge>
                      <span className="text-xs text-slate-500">{sub.semester?.name}</span>
                    </div>
                    <p className="mt-1.5 font-semibold text-sm">{sub.name}</p>
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {activeResults.resources.length > 0 && (
            <Card className="p-5 space-y-3">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <FileText className="h-4 w-4 text-blue-500" /> Matching Resources
              </h2>
              <div className="space-y-2">
                {activeResults.resources.map((res) => (
                  <Link
                    key={res.id}
                    href={`/notes?q=${encodeURIComponent(res.title)}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3 hover:border-blue-500/40 dark:border-slate-800"
                  >
                    <div>
                      <p className="font-semibold text-sm">{res.title}</p>
                      <p className="text-xs text-slate-500">
                        {res.subject?.code} · {res.category?.name}
                      </p>
                    </div>
                    <Badge variant="violet">{res.download_count} dl</Badge>
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {activeResults.units.length > 0 && (
            <Card className="p-5 space-y-3">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <BookOpen className="h-4 w-4 text-emerald-500" /> Syllabus Units
              </h2>
              <div className="space-y-2">
                {activeResults.units.map((u) => (
                  <Link
                    key={u.id}
                    href={`/syllabus?subjectId=${u.subject_id}`}
                    className="block rounded-xl border border-slate-200/80 p-3 hover:border-blue-500/40 dark:border-slate-800"
                  >
                    <p className="font-semibold text-sm">
                      Unit {u.unit_number}: {u.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {u.subject?.code} — {u.subject?.name}
                    </p>
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchPageContent />
    </Suspense>
  );
}
