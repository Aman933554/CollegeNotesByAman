import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { isGeminiConfigured, isSupabaseConfigured } from "@/lib/env";
import { DEFAULT_ACADEMIC_CATALOG } from "@/lib/academic-catalog";
import { getLocalDb } from "@/lib/local-db";
import { createClient } from "@/lib/supabase/server";

interface AggregatedMetrics {
  totalUsers: number;
  active7d: number;
  inactive14d: number;
  regLast7d: number;
  regPrev7d: number;
  topSubjects: Array<{ code: string; name: string; downloads: number; views: number }>;
  topNotes: Array<{ title: string; downloads: number; views: number }>;
  mostActiveYear: { year: string; users: number; downloads: number } | null;
  engagementByType: Array<{ type: string; count: number }>;
  underServedSubjects: Array<{ code: string; name: string; resourceCount: number }>;
}

interface AiInsightItem {
  category: string;
  headline: string;
  detail: string;
  metricBadge: string;
  recommendation: string;
}

async function collectAggregatedMetrics(): Promise<AggregatedMetrics> {
  const nowMs = Date.now();
  const iso7d = new Date(nowMs - 7 * 86400000).toISOString();
  const iso14d = new Date(nowMs - 14 * 86400000).toISOString();

  let profiles: Array<{
    id: string;
    academic_year_id?: string | null;
    last_active_at?: string | null;
    created_at: string;
  }> = [];
  let resources: Array<{
    id: string;
    title: string;
    resource_type: string;
    subject_id: string;
    academic_year_id?: string | null;
    download_count: number;
    view_count: number;
    status: string;
  }> = [];
  let activities: Array<{ activity_type: string }> = [];

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    profiles = db
      .prepare("SELECT id, academic_year_id, last_active_at, created_at FROM profiles")
      .all() as typeof profiles;
    resources = db
      .prepare(
        "SELECT id, title, resource_type, subject_id, academic_year_id, download_count, view_count, status FROM resources WHERE status = 'approved'"
      )
      .all() as typeof resources;
    activities = db
      .prepare("SELECT activity_type FROM user_activity ORDER BY created_at DESC LIMIT 2000")
      .all() as typeof activities;
  } else {
    const supabase = await createClient();
    if (supabase) {
      const [pRes, rRes, aRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, academic_year_id, last_active_at, created_at")
          .limit(5000),
        supabase
          .from("resources")
          .select(
            "id, title, resource_type, subject_id, academic_year_id, download_count, view_count, status"
          )
          .eq("status", "approved")
          .limit(2000),
        supabase
          .from("user_activity")
          .select("activity_type")
          .order("created_at", { ascending: false })
          .limit(2000),
      ]);
      profiles = (pRes.data ?? []) as typeof profiles;
      resources = (rRes.data ?? []) as typeof resources;
      activities = (aRes.data ?? []) as typeof activities;
    }
  }

  const totalUsers = profiles.length;
  const active7d = profiles.filter((p) => (p.last_active_at || p.created_at) >= iso7d).length;
  const inactive14d = profiles.filter((p) => (p.last_active_at || p.created_at) < iso14d).length;
  const regLast7d = profiles.filter((p) => p.created_at >= iso7d).length;
  const regPrev7d = profiles.filter(
    (p) => p.created_at >= iso14d && p.created_at < iso7d
  ).length;

  const subMap = new Map<
    string,
    { code: string; name: string; downloads: number; views: number; resourceCount: number }
  >();
  for (const sub of DEFAULT_ACADEMIC_CATALOG.subjects) {
    subMap.set(sub.id, {
      code: sub.code,
      name: sub.short_name || sub.name,
      downloads: 0,
      views: 0,
      resourceCount: 0,
    });
  }
  for (const r of resources) {
    const entry = subMap.get(r.subject_id);
    if (entry) {
      entry.downloads += Number(r.download_count || 0);
      entry.views += Number(r.view_count || 0);
      entry.resourceCount += 1;
    }
  }

  const topSubjects = Array.from(subMap.values())
    .sort((a, b) => b.downloads - a.downloads)
    .slice(0, 5)
    .map(({ code, name, downloads, views }) => ({ code, name, downloads, views }));

  const underServedSubjects = Array.from(subMap.values())
    .sort((a, b) => a.resourceCount - b.resourceCount || a.downloads - b.downloads)
    .slice(0, 5)
    .map(({ code, name, resourceCount }) => ({ code, name, resourceCount }));

  const topNotes = resources
    .filter((r) => r.resource_type === "notes")
    .sort((a, b) => Number(b.download_count || 0) - Number(a.download_count || 0))
    .slice(0, 5)
    .map((r) => ({
      title: r.title,
      downloads: Number(r.download_count || 0),
      views: Number(r.view_count || 0),
    }));

  const yearScores = DEFAULT_ACADEMIC_CATALOG.academicYears.map((y) => {
    const users = profiles.filter((p) => p.academic_year_id === y.id).length;
    const downloads = resources
      .filter((r) => r.academic_year_id === y.id)
      .reduce((acc, r) => acc + Number(r.download_count || 0), 0);
    return { year: y.name, users, downloads };
  });
  yearScores.sort((a, b) => b.users * 10 + b.downloads - (a.users * 10 + a.downloads));

  const actCounts = new Map<string, number>();
  for (const a of activities) {
    actCounts.set(a.activity_type, (actCounts.get(a.activity_type) ?? 0) + 1);
  }
  const engagementByType = Array.from(actCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([type, count]) => ({ type, count }));

  return {
    totalUsers,
    active7d,
    inactive14d,
    regLast7d,
    regPrev7d,
    topSubjects,
    topNotes,
    mostActiveYear: yearScores[0] || null,
    engagementByType,
    underServedSubjects,
  };
}

function buildDeterministicInsights(m: AggregatedMetrics): {
  summary: string;
  insights: AiInsightItem[];
} {
  const topSub = m.topSubjects[0];
  const topNote = m.topNotes[0];
  const topAct = m.engagementByType[0];
  const regDelta = m.regLast7d - m.regPrev7d;
  const inactivePct = m.totalUsers > 0 ? Math.round((m.inactive14d / m.totalUsers) * 100) : 0;

  return {
    summary: `Analysis generated strictly from ${m.totalUsers} database user profiles, ${m.engagementByType.reduce(
      (a, b) => a + b.count,
      0
    )} logged user activity events, and live resource download telemetry.`,
    insights: [
      {
        category: "Most Popular Subject",
        headline: topSub ? `${topSub.code} — ${topSub.name}` : "No download telemetry yet",
        detail: topSub
          ? `${topSub.downloads} downloads and ${topSub.views} views recorded across verified resources.`
          : "Subject download rankings populate automatically as students download materials.",
        metricBadge: topSub ? `${topSub.downloads} downloads` : "0 downloads",
        recommendation: topSub
          ? `Feature ${topSub.code} PYQ Revision Guides and AI Exam Prep shortcuts prominently.`
          : "Publish initial unit notes to begin tracking demand.",
      },
      {
        category: "Most Active Academic Year",
        headline: m.mostActiveYear ? m.mostActiveYear.year : "Insufficient profile data",
        detail: m.mostActiveYear
          ? `${m.mostActiveYear.users} registered students with ${m.mostActiveYear.downloads} cumulative resource downloads.`
          : "Students complete year selection during onboarding.",
        metricBadge: m.mostActiveYear ? `${m.mostActiveYear.users} users` : "0 users",
        recommendation: m.mostActiveYear
          ? `Prioritize contributor uploads and community Q&A events for ${m.mostActiveYear.year}.`
          : "Encourage onboarding completion.",
      },
      {
        category: "Most Downloaded Notes",
        headline: topNote ? topNote.title : "No notes downloads recorded yet",
        detail: topNote
          ? `Leads the Notes Library with ${topNote.downloads} downloads and ${topNote.views} PDF previews.`
          : "Download counts update automatically in real time.",
        metricBadge: topNote ? `${topNote.downloads} dl` : "0 dl",
        recommendation: "Replicate this unit-wise structured format across remaining semesters.",
      },
      {
        category: "User Registration & Retention",
        headline: `${m.regLast7d} signups in last 7 days (${regDelta >= 0 ? "+" : ""}${regDelta} vs prior week)`,
        detail: `${m.active7d} of ${m.totalUsers} users active in the last 7 days; ${m.inactive14d} (${inactivePct}%) inactive >14 days.`,
        metricBadge: `${m.active7d} active (7d)`,
        recommendation:
          m.inactive14d > 0
            ? "Publish an Exam Reminder / New PYQ announcement to re-engage inactive >14d students."
            : "Retention is healthy; promote student referral rewards to accelerate organic signups.",
      },
      {
        category: "Student Engagement Trend",
        headline: topAct
          ? `Top behavior: ${topAct.type.replaceAll("_", " ")} (${topAct.count} events)`
          : "Awaiting activity events",
        detail:
          m.engagementByType.length > 0
            ? m.engagementByType
                .slice(0, 4)
                .map((e) => `${e.type}: ${e.count}`)
                .join(" · ")
            : "Logins, note views, downloads, bookmarks, and AI chats populate user_activity.",
        metricBadge: `${m.engagementByType.reduce((a, b) => a + b.count, 0)} events`,
        recommendation: "Highlight AI Assistant and Daily Quiz inside high-traffic resource views.",
      },
      {
        category: "Resource Demand Coverage",
        headline: `${m.underServedSubjects.map((s) => s.code).slice(0, 3).join(", ")}`,
        detail: `Lowest resource coverage subjects: ${m.underServedSubjects
          .map((s) => `${s.code} (${s.resourceCount})`)
          .join(", ")}.`,
        metricBadge: "Coverage check",
        recommendation:
          "Encourage contributors to upload extra PYQ solved papers & assignments for these codes.",
      },
    ],
  };
}

async function buildAiAnalyticsResponse() {
  const metrics = await collectAggregatedMetrics();
  const baseline = buildDeterministicInsights(metrics);
  const geminiLive = isGeminiConfigured();

  if (!geminiLive) {
    return {
      engine: "statistical" as const,
      generatedAt: new Date().toISOString(),
      metrics,
      summary: baseline.summary,
      insights: baseline.insights,
    };
  }

  try {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const prompt = [
      "You are the STUDYVERSE Product & Academic Analytics AI.",
      "Analyze ONLY the following real database metrics. NEVER invent numbers or extrapolate statistics not shown here.",
      JSON.stringify(metrics),
      'Return valid JSON with shape: { "summary": string, "insights": [{ "category": string, "headline": string, "detail": string, "metricBadge": string, "recommendation": string }] } with 6 concise insights covering Popular Subjects, Active Academic Year, Downloaded Notes, Registration Trends, Inactive Users, and Resource Demand.',
    ].join("\n\n");

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
        }),
      }
    );

    if (res.ok) {
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) {
        const parsed = JSON.parse(rawText) as { summary?: string; insights?: AiInsightItem[] };
        if (parsed.summary && Array.isArray(parsed.insights) && parsed.insights.length > 0) {
          return {
            engine: "gemini" as const,
            generatedAt: new Date().toISOString(),
            metrics,
            summary: parsed.summary,
            insights: parsed.insights.slice(0, 6),
          };
        }
      }
    }
  } catch {
    // Fall back safely to verified statistical engine
  }

  return {
    engine: "statistical" as const,
    generatedAt: new Date().toISOString(),
    metrics,
    summary: baseline.summary,
    insights: baseline.insights,
  };
}

export async function GET() {
  const auth = await requireApiRole(["admin"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  return NextResponse.json(await buildAiAnalyticsResponse());
}

export async function POST() {
  const auth = await requireApiRole(["admin"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  return NextResponse.json(await buildAiAnalyticsResponse());
}
