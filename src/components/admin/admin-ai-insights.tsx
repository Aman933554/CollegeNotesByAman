"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { BrainCircuit, RefreshCw, Sparkles, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

interface AiAnalyticsResponse {
  engine: "gemini" | "statistical";
  generatedAt: string;
  summary: string;
  insights: Array<{
    category: string;
    headline: string;
    detail: string;
    metricBadge: string;
    recommendation: string;
  }>;
  metrics: {
    totalUsers: number;
    active7d: number;
    inactive14d: number;
    regLast7d: number;
    regPrev7d: number;
    topSubjects: Array<{ code: string; name: string; downloads: number; views: number }>;
    topNotes: Array<{ title: string; downloads: number; views: number }>;
    underServedSubjects: Array<{ code: string; name: string; resourceCount: number }>;
  };
}

export function AdminAiInsights() {
  const { data, isFetching, refetch } = useQuery<AiAnalyticsResponse>({
    queryKey: ["admin-ai-analytics"],
    queryFn: async () => {
      const res = await fetch("/api/admin/ai-analytics");
      if (!res.ok) throw new Error("Failed to load AI analytics");
      return res.json();
    },
  });

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="violet">
                <BrainCircuit className="mr-1 h-3 w-3" />
                {data?.engine === "gemini"
                  ? "Gemini AI Analytics Engine"
                  : "Verified Statistical Analytics Engine"}
              </Badge>
              {data?.generatedAt && (
                <span className="text-[11px] text-slate-500">
                  Generated {formatDate(data.generatedAt)}
                </span>
              )}
            </div>
            <h2 className="mt-2 text-lg font-bold">
              AI-Powered Academic & Growth Intelligence
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {data?.summary ||
                "Analyzing live database metrics across users, subjects, resource downloads, and activity logs..."}
            </p>
          </div>

          <Button size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
            {isFetching ? "Analyzing..." : "Refresh AI Insights"}
          </Button>
        </div>
      </Card>

      {/* Structured AI Insight Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(data?.insights ?? []).map((item) => (
          <Card key={item.category} className="flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-500">
                  {item.category}
                </span>
                <Badge variant="neutral">{item.metricBadge}</Badge>
              </div>
              <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                {item.headline}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {item.detail}
              </p>
            </div>

            <div className="mt-4 rounded-xl border border-blue-500/20 bg-blue-500/5 p-3 text-[11px] text-blue-700 dark:text-blue-300">
              <strong className="flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> Actionable Insight:
              </strong>
              <span className="mt-0.5 block">{item.recommendation}</span>
            </div>
          </Card>
        ))}
      </div>

      {/* Real Database Leader Tables */}
      {data?.metrics && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              Top 5 Subjects by Download Demand
            </h3>
            <div className="space-y-2.5">
              {data.metrics.topSubjects.map((sub, i) => (
                <div
                  key={sub.code}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs dark:border-slate-800"
                >
                  <div>
                    <span className="mr-2 font-mono font-bold text-blue-500">#{i + 1}</span>
                    <span className="font-semibold">{sub.code}</span>
                    <span className="ml-2 text-slate-500">{sub.name}</span>
                  </div>
                  <Badge variant="success">
                    {sub.downloads} dl · {sub.views} views
                  </Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 text-sm font-bold">Top 5 Downloaded Notes</h3>
            <div className="space-y-2.5">
              {data.metrics.topNotes.map((note, i) => (
                <div
                  key={`${note.title}-${i}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs dark:border-slate-800"
                >
                  <span className="truncate font-medium">
                    <span className="mr-2 font-mono font-bold text-violet-500">#{i + 1}</span>
                    {note.title}
                  </span>
                  <Badge variant="violet" className="shrink-0">
                    {note.downloads} dl
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
