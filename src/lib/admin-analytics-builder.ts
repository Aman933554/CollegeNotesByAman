import { DEFAULT_ACADEMIC_CATALOG } from "@/lib/academic-catalog";

export type AnalyticsRange = "today" | "7d" | "30d" | "90d" | "custom";

export interface RawProfileRow {
  id: string;
  role?: string | null;
  branch_id?: string | null;
  academic_year_id?: string | null;
  semester_id?: string | null;
  auth_provider?: string | null;
  is_active?: boolean | number | null;
  last_active_at?: string | null;
  last_login_at?: string | null;
  created_at: string;
}

export interface RawResourceRow {
  id: string;
  title?: string;
  resource_type?: string | null;
  category_id?: string | null;
  subject_id?: string | null;
  academic_year_id?: string | null;
  download_count?: number | null;
  view_count?: number | null;
  status?: string | null;
  created_at: string;
}

export interface RawDownloadRow {
  resource_id?: string | null;
  user_id?: string | null;
  downloaded_at: string;
}

export interface RawActivityRow {
  user_id: string;
  activity_type: string;
  created_at: string;
}

export interface RawSessionRow {
  user_id: string;
  last_seen_at: string;
}

export function resolveDateWindow(
  rangeParam: string | null,
  fromParam: string | null,
  toParam: string | null
): { range: AnalyticsRange; startMs: number; endMs: number; days: string[] } {
  const range: AnalyticsRange =
    rangeParam === "today" ||
    rangeParam === "7d" ||
    rangeParam === "30d" ||
    rangeParam === "90d" ||
    rangeParam === "custom"
      ? rangeParam
      : "30d";

  const now = new Date();
  const endDate =
    range === "custom" && toParam ? new Date(`${toParam}T23:59:59.999Z`) : now;
  const validEnd = Number.isNaN(endDate.getTime()) ? now : endDate;

  let startDate: Date;
  if (range === "today") {
    startDate = new Date(validEnd);
    startDate.setUTCHours(0, 0, 0, 0);
  } else if (range === "7d") {
    startDate = new Date(validEnd.getTime() - 6 * 86400000);
    startDate.setUTCHours(0, 0, 0, 0);
  } else if (range === "90d") {
    startDate = new Date(validEnd.getTime() - 89 * 86400000);
    startDate.setUTCHours(0, 0, 0, 0);
  } else if (range === "custom" && fromParam) {
    const parsedFrom = new Date(`${fromParam}T00:00:00.000Z`);
    startDate = Number.isNaN(parsedFrom.getTime())
      ? new Date(validEnd.getTime() - 29 * 86400000)
      : parsedFrom;
  } else {
    startDate = new Date(validEnd.getTime() - 29 * 86400000);
    startDate.setUTCHours(0, 0, 0, 0);
  }

  const startMs = startDate.getTime();
  const endMs = validEnd.getTime();
  const maxSpanDays = Math.min(120, Math.max(1, Math.ceil((endMs - startMs) / 86400000) + 1));

  const days: string[] = [];
  for (let i = 0; i < maxSpanDays; i++) {
    const d = new Date(startMs + i * 86400000);
    if (d.getTime() > endMs + 86400000) break;
    days.push(d.toISOString().slice(0, 10));
  }

  return { range, startMs, endMs, days };
}

export function buildAdminOverviewPayload(input: {
  profiles: RawProfileRow[];
  resources: RawResourceRow[];
  downloads: RawDownloadRow[];
  activities: RawActivityRow[];
  sessions: RawSessionRow[];
  pendingApprovals: number;
  openReports: number;
  pendingApplications: number;
  range: AnalyticsRange;
  startMs: number;
  endMs: number;
  days: string[];
}) {
  const nowMs = Date.now();
  const todayStartIso = new Date(new Date().setUTCHours(0, 0, 0, 0)).toISOString();
  const sevenDaysIso = new Date(nowMs - 7 * 86400000).toISOString();
  const thirtyDaysIso = new Date(nowMs - 30 * 86400000).toISOString();
  const fiveMinutesIso = new Date(nowMs - 5 * 60000).toISOString();

  const cseBranch = DEFAULT_ACADEMIC_CATALOG.branches.find((b) => b.code === "CSE");
  const aimlBranch = DEFAULT_ACADEMIC_CATALOG.branches.find((b) => b.code === "CSE-AIML");

  const activeUsersTodaySet = new Set<string>();
  const active7dSet = new Set<string>();
  const mauSet = new Set<string>();
  const onlineNowSet = new Set<string>();

  for (const p of input.profiles) {
    const act = p.last_active_at || p.last_login_at || p.created_at;
    if (act >= todayStartIso) activeUsersTodaySet.add(p.id);
    if (act >= sevenDaysIso) active7dSet.add(p.id);
    if (act >= thirtyDaysIso) mauSet.add(p.id);
  }
  for (const a of input.activities) {
    if (a.created_at >= todayStartIso) activeUsersTodaySet.add(a.user_id);
    if (a.created_at >= sevenDaysIso) active7dSet.add(a.user_id);
    if (a.created_at >= thirtyDaysIso) mauSet.add(a.user_id);
  }
  for (const s of input.sessions) {
    if (s.last_seen_at >= fiveMinutesIso) {
      onlineNowSet.add(s.user_id);
      activeUsersTodaySet.add(s.user_id);
    }
  }

  const totalUsers = input.profiles.length;
  const dailyRegistrations = input.profiles.filter((p) => p.created_at >= todayStartIso).length;
  const weeklyRegistrations = input.profiles.filter((p) => p.created_at >= sevenDaysIso).length;
  const cseStudents = input.profiles.filter((p) => p.branch_id === cseBranch?.id).length;
  const aimlStudents = input.profiles.filter((p) => p.branch_id === aimlBranch?.id).length;
  const googleUsers = input.profiles.filter(
    (p) => (p.auth_provider || "email").toLowerCase() === "google"
  ).length;
  const emailUsers = totalUsers - googleUsers;
  const suspendedUsers = input.profiles.filter(
    (p) => p.is_active === false || p.is_active === 0
  ).length;

  const totalNotes = input.resources.filter((r) => r.resource_type === "notes").length;
  const totalPyqs = input.resources.filter((r) => r.resource_type === "pyq").length;
  const totalDownloads =
    input.downloads.length +
    input.resources.reduce((acc, r) => acc + Number(r.download_count || 0), 0);

  // Day-by-day buckets for selected date range
  const dayMap = new Map<
    string,
    {
      date: string;
      fullDate: string;
      registrations: number;
      dauUsers: Set<string>;
      downloads: number;
      uploads: number;
    }
  >();
  for (const d of input.days) {
    dayMap.set(d, {
      date: d.slice(5),
      fullDate: d,
      registrations: 0,
      dauUsers: new Set<string>(),
      downloads: 0,
      uploads: 0,
    });
  }

  for (const p of input.profiles) {
    const key = p.created_at.slice(0, 10);
    const bucket = dayMap.get(key);
    if (bucket) {
      bucket.registrations += 1;
      bucket.dauUsers.add(p.id);
    }
    const activeKey = (p.last_active_at || "").slice(0, 10);
    const actBucket = dayMap.get(activeKey);
    if (actBucket) actBucket.dauUsers.add(p.id);
  }

  for (const a of input.activities) {
    const bucket = dayMap.get(a.created_at.slice(0, 10));
    if (bucket) bucket.dauUsers.add(a.user_id);
  }

  for (const d of input.downloads) {
    const bucket = dayMap.get(d.downloaded_at.slice(0, 10));
    if (bucket) bucket.downloads += 1;
  }

  for (const r of input.resources) {
    const bucket = dayMap.get(r.created_at.slice(0, 10));
    if (bucket) bucket.uploads += 1;
  }

  const timeline = Array.from(dayMap.values()).map((b) => ({
    date: b.date,
    fullDate: b.fullDate,
    registrations: b.registrations,
    dau: b.dauUsers.size,
    downloads: b.downloads,
    uploads: b.uploads,
  }));

  // 6-Month MAU Trend
  const monthBuckets = new Map<
    string,
    { month: string; activeUsers: Set<string>; registrations: number }
  >();
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setUTCMonth(d.getUTCMonth() - i, 1);
    const ym = d.toISOString().slice(0, 7);
    const label = d.toLocaleString("en-US", { month: "short", year: "2-digit" });
    monthBuckets.set(ym, { month: label, activeUsers: new Set<string>(), registrations: 0 });
  }
  for (const p of input.profiles) {
    const regB = monthBuckets.get(p.created_at.slice(0, 7));
    if (regB) {
      regB.registrations += 1;
      regB.activeUsers.add(p.id);
    }
    const actB = monthBuckets.get((p.last_active_at || "").slice(0, 7));
    if (actB) actB.activeUsers.add(p.id);
  }
  for (const a of input.activities) {
    const actB = monthBuckets.get(a.created_at.slice(0, 7));
    if (actB) actB.activeUsers.add(a.user_id);
  }

  const monthlyActiveUsersTrend = Array.from(monthBuckets.values()).map((b) => ({
    month: b.month,
    mau: b.activeUsers.size,
    registrations: b.registrations,
  }));

  // Branch Distribution
  const unassignedBranch = totalUsers - cseStudents - aimlStudents;
  const branchDistribution = [
    { name: "B.Tech CSE", count: cseStudents },
    { name: "CSE (AI & ML)", count: aimlStudents },
    ...(unassignedBranch > 0 ? [{ name: "Onboarding Pending", count: unassignedBranch }] : []),
  ];

  // Semester Distribution (Sem 1..8)
  const semesterDistribution = DEFAULT_ACADEMIC_CATALOG.semesters.map((sem) => ({
    semester: `Sem ${sem.semester_number}`,
    count: input.profiles.filter((p) => p.semester_id === sem.id).length,
  }));

  // Auth Provider Distribution
  const authProviderDistribution = [
    { provider: "Email & Password", count: emailUsers },
    { provider: "Google OAuth", count: googleUsers },
  ];

  // Resource Download Analytics by Group
  const typeGroups = [
    { key: "notes", label: "Notes" },
    { key: "pyq", label: "PYQ Papers" },
    { key: "assignment", label: "Assignments" },
    { key: "lab-manual", label: "Lab & Practicals" },
  ];
  const resourceDownloadAnalytics = typeGroups.map((g) => {
    const matching = input.resources.filter((r) =>
      g.key === "lab-manual"
        ? ["lab-manual", "practical-file", "viva", "lab-program"].includes(
            String(r.resource_type || "")
          )
        : r.resource_type === g.key
    );
    return {
      type: g.label,
      resources: matching.length,
      downloads: matching.reduce((acc, r) => acc + Number(r.download_count || 0), 0),
    };
  });

  // Top Popular Subjects
  const subjectDownloads = new Map<string, { name: string; value: number }>();
  for (const r of input.resources) {
    const sub = DEFAULT_ACADEMIC_CATALOG.subjects.find((s) => s.id === r.subject_id);
    const code = sub?.code || "Other";
    const name = sub?.short_name || sub?.name || "Subject";
    const cur = subjectDownloads.get(code) || { name, value: 0 };
    cur.value += Number(r.download_count || 0);
    subjectDownloads.set(code, cur);
  }
  const popularSubjects = Array.from(subjectDownloads.entries())
    .sort((a, b) => b[1].value - a[1].value)
    .slice(0, 8)
    .map(([label, meta]) => ({ label, name: meta.name, value: meta.value }));

  return {
    range: input.range,
    metrics: {
      totalUsers,
      totalStudents: totalUsers,
      activeUsersToday: activeUsersTodaySet.size,
      activeStudents: active7dSet.size,
      dailyRegistrations,
      weeklyRegistrations,
      monthlyActiveUsers: mauSet.size,
      onlineNow: onlineNowSet.size,
      cseStudents,
      aimlStudents,
      googleUsers,
      emailUsers,
      suspendedUsers,
      totalNotes,
      totalPyqs,
      totalResources: input.resources.length,
      totalDownloads,
      pendingApprovals: input.pendingApprovals,
      openReports: input.openReports,
      pendingApplications: input.pendingApplications,
    },
    charts: {
      timeline,
      monthlyActiveUsersTrend,
      branchDistribution,
      semesterDistribution,
      authProviderDistribution,
      resourceDownloadAnalytics,
      popularSubjects,
    },
  };
}
