"use client";

import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  Database,
  FileCheck2,
  Megaphone,
  Plus,
  Radio,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { UploadResourceModal } from "@/components/resources/upload-resource-modal";
import { AdminCharts, type AdminChartsData } from "@/components/admin/admin-charts";
import { AdminAiInsights } from "@/components/admin/admin-ai-insights";
import { AdminUsersPanel } from "@/components/admin/admin-users-panel";
import { useAcademicCatalog } from "@/hooks/use-academic-catalog";
import { useToast } from "@/components/providers/toast-provider";
import { createClient } from "@/lib/supabase/client";
import type { AnalyticsRange } from "@/lib/admin-analytics-builder";
import { formatBytes, formatDate } from "@/lib/utils";
import type {
  AnnouncementItem,
  ReportItem,
  ResourceItem,
} from "@/types/database";

type AdminTab =
  | "overview"
  | "ai-analytics"
  | "users"
  | "resources"
  | "academic"
  | "reports";

interface OverviewResponse {
  mode: "local" | "supabase";
  range: AnalyticsRange;
  metrics: {
    totalUsers: number;
    totalStudents: number;
    activeUsersToday: number;
    activeStudents: number;
    dailyRegistrations: number;
    weeklyRegistrations: number;
    monthlyActiveUsers: number;
    onlineNow: number;
    cseStudents: number;
    aimlStudents: number;
    googleUsers: number;
    emailUsers: number;
    suspendedUsers: number;
    totalNotes: number;
    totalPyqs: number;
    totalResources: number;
    totalDownloads: number;
    pendingApprovals: number;
    openReports: number;
    pendingApplications: number;
  };
  charts: AdminChartsData;
}

interface RealtimeResponse {
  mode: "local" | "supabase";
  onlineNow: number;
  todayRegistrations: number;
  downloadsToday: number;
  onlineUsers: Array<{
    userId: string;
    fullName: string;
    role: string;
    currentPage: string;
    lastSeenAt: string;
  }>;
  recentEvents: Array<{
    id: string;
    userId: string;
    userName: string;
    activityType: string;
    title: string;
    createdAt: string;
  }>;
}

export default function AdminDashboardPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: catalog, refetch: refetchCatalog } = useAcademicCatalog();

  const [tab, setTab] = useState<AdminTab>("overview");
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [resourceStatusFilter, setResourceStatusFilter] = useState("pending");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [supabaseRealtimeLive, setSupabaseRealtimeLive] = useState(false);

  // Academic creation forms
  const [subjectForm, setSubjectForm] = useState({
    branch_id: "",
    semester_id: "",
    code: "",
    name: "",
    short_name: "",
    credits: "4",
    university: "AKTU",
    description: "",
  });
  const [unitForm, setUnitForm] = useState({
    subject_id: "",
    unit_number: "1",
    title: "",
    topics: "",
  });
  const [announcementForm, setAnnouncementForm] = useState({
    title: "",
    content: "",
    priority: "info",
    sendEmail: false,
  });

  const { data: overview, error: overviewErr, refetch: refetchOverview } =
    useQuery<OverviewResponse>({
      queryKey: ["admin-overview", range, customFrom, customTo],
      queryFn: async () => {
        const p = new URLSearchParams({ range });
        if (range === "custom" && customFrom) p.set("from", customFrom);
        if (range === "custom" && customTo) p.set("to", customTo);
        const res = await fetch(`/api/admin/overview?${p.toString()}`);
        if (!res.ok) throw new Error("Admin access required");
        return res.json();
      },
    });

  const { data: realtime, refetch: refetchRealtime } = useQuery<RealtimeResponse>({
    queryKey: ["admin-realtime"],
    queryFn: async () => {
      const res = await fetch("/api/admin/realtime");
      if (!res.ok) throw new Error("Realtime unavailable");
      return res.json();
    },
    refetchInterval: 6000,
    enabled: !overviewErr,
  });

  // Connect Supabase Realtime subscriptions when configured
  useEffect(() => {
    const supabase = createClient();
    if (!supabase || overviewErr) return;

    const channel = supabase
      .channel("admin-realtime-dashboard")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        () => {
          refetchOverview();
          refetchRealtime();
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "user_activity" },
        () => {
          refetchRealtime();
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "downloads" },
        () => {
          refetchOverview();
          refetchRealtime();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_sessions" },
        () => {
          refetchRealtime();
        }
      )
      .subscribe((status) => {
        setSupabaseRealtimeLive(status === "SUBSCRIBED");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [overviewErr, refetchOverview, refetchRealtime]);

  const { data: resourcesData, refetch: refetchResources } = useQuery<{
    resources: ResourceItem[];
  }>({
    queryKey: ["admin-resources", resourceStatusFilter],
    queryFn: () =>
      fetch(`/api/admin/resources?status=${resourceStatusFilter}`).then((r) => r.json()),
    enabled: tab === "resources",
  });

  const { data: reportsData, refetch: refetchReports } = useQuery<{
    reports: ReportItem[];
    announcements: AnnouncementItem[];
  }>({
    queryKey: ["admin-reports"],
    queryFn: () => fetch("/api/admin/academic").then((r) => r.json()),
    enabled: tab === "reports",
  });

  const { data: supportData, refetch: refetchSupport } = useQuery<{
    messages: Array<{
      id: string;
      name: string;
      email: string;
      subject: string;
      message: string;
      status: string;
      created_at: string;
    }>;
  }>({
    queryKey: ["admin-support-messages"],
    queryFn: () => fetch("/api/support").then((r) => r.json()),
    enabled: tab === "reports",
  });

  const updateSupportStatus = async (id: string, status: "open" | "resolved") => {
    const res = await fetch("/api/support", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      toast({ title: `Feedback marked ${status}`, variant: "success" });
      refetchSupport();
    }
  };

  if (overviewErr) {
    return (
      <Card className="p-8 text-center">
        <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-rose-500" />
        <h1 className="text-lg font-bold">Admin Access Required</h1>
        <p className="mt-1 text-xs text-slate-500">
          Only accounts with the <code>admin</code> role can access this console.
        </p>
      </Card>
    );
  }

  const moderateResource = async (id: string, action: "approve" | "reject") => {
    const rejection_reason =
      action === "reject" ? window.prompt("Optional rejection reason:") || "" : undefined;
    const res = await fetch("/api/admin/resources", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, rejection_reason }),
    });
    if (res.ok) {
      toast({ title: `Resource ${action}d`, variant: "success" });
      refetchResources();
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    }
  };

  const deleteResource = async (id: string) => {
    const res = await fetch(`/api/resources/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Resource deleted", variant: "info" });
      refetchResources();
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/academic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "subject", ...subjectForm }),
    });
    if (res.ok) {
      toast({ title: "Subject created!", variant: "success" });
      setSubjectForm({ ...subjectForm, code: "", name: "", short_name: "", description: "" });
      refetchCatalog();
    }
  };

  const handleCreateUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/academic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "unit", ...unitForm }),
    });
    if (res.ok) {
      toast({ title: "Syllabus unit added!", variant: "success" });
      setUnitForm({ ...unitForm, title: "", topics: "" });
      refetchCatalog();
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/academic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "announcement", ...announcementForm }),
    });
    if (res.ok) {
      toast({ title: "Announcement published!", variant: "success" });
      setAnnouncementForm({ title: "", content: "", priority: "info", sendEmail: false });
      refetchReports();
    }
  };

  const resolveReport = async (reportId: string, status: "resolved" | "dismissed") => {
    const res = await fetch("/api/admin/academic", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, status }),
    });
    if (res.ok) {
      toast({ title: `Report ${status}`, variant: "success" });
      refetchReports();
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    }
  };

  const m = overview?.metrics;
  const onlineNow = realtime?.onlineNow ?? m?.onlineNow ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="violet">RBAC Protected Admin Console</Badge>
            <Badge variant={supabaseRealtimeLive ? "success" : "neutral"}>
              <Radio className="mr-1 h-3 w-3 animate-pulse" />
              {supabaseRealtimeLive
                ? "Supabase Realtime Connected"
                : overview?.mode === "supabase"
                  ? "Supabase Live Sync"
                  : "Local SQLite Live Sync"}
            </Badge>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">
            STUDYVERSE User & Analytics Command Center
          </h1>
        </div>
        <Button onClick={() => setUploadOpen(true)}>
          <Plus className="h-4 w-4" /> Publish Official Resource
        </Button>
      </div>

      {/* Real-Time Presence & Event Pulse Bar */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="flex items-center gap-2 font-semibold text-emerald-500">
              <span className="h-2.5 w-2.5 animate-ping rounded-full bg-emerald-500" />
              {onlineNow} Active Online (5m heartbeat)
            </span>
            <span className="text-slate-500">
              Today Signups: <strong className="text-slate-900 dark:text-white">{realtime?.todayRegistrations ?? m?.dailyRegistrations ?? 0}</strong>
            </span>
            <span className="text-slate-500">
              Downloads Today: <strong className="text-slate-900 dark:text-white">{realtime?.downloadsToday ?? 0}</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(realtime?.onlineUsers ?? []).slice(0, 4).map((ou) => (
              <Badge key={ou.userId} variant="success">
                {ou.fullName} · {ou.currentPage}
              </Badge>
            ))}
          </div>
        </div>
      </Card>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "overview", label: "Analytics & Charts", icon: BarChart3 },
          { id: "ai-analytics", label: "AI Analytics", icon: BrainCircuit },
          { id: "users", label: `User Management (${m?.totalUsers ?? 0})`, icon: Users },
          { id: "resources", label: `Moderation (${m?.pendingApprovals ?? 0})`, icon: FileCheck2 },
          { id: "academic", label: "Catalog & Syllabus", icon: Database },
          { id: "reports", label: `Reports & Notices (${m?.openReports ?? 0})`, icon: AlertTriangle },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as AdminTab)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                tab === t.id
                  ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow"
                  : "glass-card text-slate-600 hover:text-blue-500 dark:text-slate-300"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ANALYTICS OVERVIEW & RECHARTS */}
      {tab === "overview" && m && overview?.charts && (
        <div className="space-y-6">
          {/* 10 Core Real-DB KPI Cards */}
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
            <Card className="p-4">
              <p className="text-xs text-slate-500">Total Registered Users</p>
              <p className="mt-1 text-2xl font-bold">{m.totalUsers}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Active Users Today</p>
              <p className="mt-1 text-2xl font-bold text-emerald-500">{m.activeUsersToday}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Daily New Registrations</p>
              <p className="mt-1 text-2xl font-bold text-blue-500">{m.dailyRegistrations}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Weekly Registrations</p>
              <p className="mt-1 text-2xl font-bold text-violet-500">{m.weeklyRegistrations}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Monthly Active Users</p>
              <p className="mt-1 text-2xl font-bold text-cyan-500">{m.monthlyActiveUsers}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Total CSE Students</p>
              <p className="mt-1 text-2xl font-bold text-blue-500">{m.cseStudents}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Total AI & ML Students</p>
              <p className="mt-1 text-2xl font-bold text-violet-500">{m.aimlStudents}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Google Auth Users</p>
              <p className="mt-1 text-2xl font-bold text-amber-500">{m.googleUsers}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Email Auth Users</p>
              <p className="mt-1 text-2xl font-bold">{m.emailUsers}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Total Resource Downloads</p>
              <p className="mt-1 text-2xl font-bold text-emerald-500">{m.totalDownloads}</p>
            </Card>
          </div>

          <AdminCharts
            charts={overview.charts}
            range={range}
            onRangeChange={setRange}
            customFrom={customFrom}
            customTo={customTo}
            onCustomFromChange={setCustomFrom}
            onCustomToChange={setCustomTo}
          />

          {/* Live User Activity Stream */}
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold">
              <Activity className="h-4 w-4 text-emerald-500" />
              Real-Time User Activity Feed
            </h2>
            {(realtime?.recentEvents ?? []).length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">
                Waiting for live student events (logins, note views, downloads, AI chats)...
              </p>
            ) : (
              <div className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {realtime?.recentEvents.slice(0, 10).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="neutral">{ev.activityType}</Badge>
                      <span className="font-semibold">{ev.userName}</span>
                      <span className="text-slate-500">{ev.title}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">{formatDate(ev.createdAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 2: AI ANALYTICS */}
      {tab === "ai-analytics" && <AdminAiInsights />}

      {/* TAB 3: USER MANAGEMENT TABLE & INSPECTOR */}
      {tab === "users" && <AdminUsersPanel catalog={catalog} />}

      {/* TAB 4: RESOURCE MODERATION */}
      {tab === "resources" && (
        <div className="space-y-4">
          <div className="flex gap-2">
            {["pending", "approved", "rejected", "all"].map((st) => (
              <Button
                key={st}
                size="sm"
                variant={resourceStatusFilter === st ? "default" : "outline"}
                onClick={() => setResourceStatusFilter(st)}
              >
                {st.toUpperCase()}
              </Button>
            ))}
          </div>

          <Card className="divide-y divide-slate-200/70 dark:divide-slate-800">
            {(resourcesData?.resources ?? []).map((r) => (
              <div
                key={r.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        r.status === "approved"
                          ? "success"
                          : r.status === "rejected"
                          ? "danger"
                          : "warning"
                      }
                    >
                      {r.status}
                    </Badge>
                    <Badge variant="neutral">{r.category?.name}</Badge>
                    <span className="text-xs text-slate-500">
                      {r.subject?.code} · {formatBytes(r.file_size_bytes)} · by{" "}
                      {r.uploader?.full_name || "User"}
                    </span>
                  </div>
                  <p className="mt-1 font-semibold">{r.title}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {r.status !== "approved" && (
                    <Button size="sm" onClick={() => moderateResource(r.id, "approve")}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </Button>
                  )}
                  {r.status !== "rejected" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => moderateResource(r.id, "reject")}
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => deleteResource(r.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
            {(resourcesData?.resources ?? []).length === 0 && (
              <p className="p-8 text-center text-xs text-slate-500">
                No resources in this moderation queue.
              </p>
            )}
          </Card>
        </div>
      )}

      {/* TAB 5: ACADEMIC CATALOG */}
      {tab === "academic" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h2 className="mb-3 text-base font-bold">Add New Subject</h2>
            <form onSubmit={handleCreateSubject} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Select
                  required
                  value={subjectForm.branch_id}
                  onChange={(e) =>
                    setSubjectForm({ ...subjectForm, branch_id: e.target.value })
                  }
                >
                  <option value="">Select Branch</option>
                  {(catalog?.branches ?? []).map((b) => (
                    <option key={b.id} value={b.id}>{b.short_name}</option>
                  ))}
                </Select>
                <Select
                  required
                  value={subjectForm.semester_id}
                  onChange={(e) =>
                    setSubjectForm({ ...subjectForm, semester_id: e.target.value })
                  }
                >
                  <option value="">Select Semester</option>
                  {(catalog?.semesters ?? []).map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  required
                  value={subjectForm.code}
                  onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                  placeholder="Code (e.g. BCS504)"
                />
                <Input
                  required
                  type="number"
                  value={subjectForm.credits}
                  onChange={(e) =>
                    setSubjectForm({ ...subjectForm, credits: e.target.value })
                  }
                  placeholder="Credits"
                />
              </div>
              <Input
                required
                value={subjectForm.name}
                onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                placeholder="Full Subject Name"
              />
              <Textarea
                value={subjectForm.description}
                onChange={(e) =>
                  setSubjectForm({ ...subjectForm, description: e.target.value })
                }
                placeholder="Brief subject overview"
              />
              <Button type="submit">Add Subject</Button>
            </form>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 text-base font-bold">Add Syllabus Unit</h2>
            <form onSubmit={handleCreateUnit} className="space-y-3">
              <Select
                required
                value={unitForm.subject_id}
                onChange={(e) => setUnitForm({ ...unitForm, subject_id: e.target.value })}
              >
                <option value="">Select Subject</option>
                {(catalog?.subjects ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name} ({s.branch?.code})
                  </option>
                ))}
              </Select>
              <div className="grid grid-cols-3 gap-3">
                <Input
                  required
                  type="number"
                  min={1}
                  max={10}
                  value={unitForm.unit_number}
                  onChange={(e) =>
                    setUnitForm({ ...unitForm, unit_number: e.target.value })
                  }
                  placeholder="Unit #"
                />
                <Input
                  required
                  value={unitForm.title}
                  onChange={(e) => setUnitForm({ ...unitForm, title: e.target.value })}
                  placeholder="Unit Title"
                  className="col-span-2"
                />
              </div>
              <Textarea
                value={unitForm.topics}
                onChange={(e) => setUnitForm({ ...unitForm, topics: e.target.value })}
                placeholder="Comma-separated topics (e.g. B-Trees, Hashing, AVL)"
              />
              <Button type="submit">Add Syllabus Unit</Button>
            </form>
          </Card>
        </div>
      )}

      {/* TAB 6: REPORTS & ANNOUNCEMENTS */}
      {tab === "reports" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-3 p-5">
            <h2 className="text-base font-bold">Reported Resources</h2>
            {(reportsData?.reports ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">No resource reports submitted.</p>
            ) : (
              reportsData?.reports.map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-xl border border-slate-200/80 p-3 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">{rep.resource?.title}</p>
                    <Badge variant={rep.status === "open" ? "danger" : "success"}>
                      {rep.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {rep.reason} {rep.details ? `— ${rep.details}` : ""} ·{" "}
                    {formatDate(rep.created_at)}
                  </p>
                  {rep.status === "open" && (
                    <div className="mt-2 flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => resolveReport(rep.id, "resolved")}
                      >
                        Mark Resolved
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => resolveReport(rep.id, "dismissed")}
                      >
                        Dismiss
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Megaphone className="h-4 w-4 text-amber-400" /> Publish Announcement
            </h2>
            <form onSubmit={handleCreateAnnouncement} className="space-y-3">
              <Input
                required
                value={announcementForm.title}
                onChange={(e) =>
                  setAnnouncementForm({ ...announcementForm, title: e.target.value })
                }
                placeholder="Announcement Title"
              />
              <Select
                value={announcementForm.priority}
                onChange={(e) =>
                  setAnnouncementForm({ ...announcementForm, priority: e.target.value })
                }
              >
                <option value="info">Info</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </Select>
              <Textarea
                required
                value={announcementForm.content}
                onChange={(e) =>
                  setAnnouncementForm({ ...announcementForm, content: e.target.value })
                }
                placeholder="Announcement message for students..."
              />
              <label className="flex items-center gap-2 text-xs text-slate-500">
                <input
                  type="checkbox"
                  checked={announcementForm.sendEmail}
                  onChange={(e) =>
                    setAnnouncementForm({ ...announcementForm, sendEmail: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-blue-600"
                />
                Send transactional email notice to active students (if Resend is configured)
              </label>
              <Button type="submit">Publish Announcement</Button>
            </form>
          </Card>
          </div>

          <Card className="space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <CheckCircle2 className="h-4 w-4 text-blue-500" /> Student Support &amp; Feedback
              </h2>
              <Badge variant="neutral">{supportData?.messages?.length ?? 0} total</Badge>
            </div>
            {(supportData?.messages ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">No feedback messages submitted yet.</p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {(supportData?.messages ?? []).map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold">{msg.subject}</p>
                      <Badge variant={msg.status === "open" ? "warning" : "success"}>
                        {msg.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {msg.name} ({msg.email}) · {formatDate(msg.created_at)}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-xs text-slate-700 dark:text-slate-300">
                      {msg.message}
                    </p>
                    <div className="mt-3 flex gap-2">
                      {msg.status === "open" ? (
                        <Button
                          size="sm"
                          onClick={() => updateSupportStatus(msg.id, "resolved")}
                        >
                          Mark Resolved
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateSupportStatus(msg.id, "open")}
                        >
                          Reopen
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <UploadResourceModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={() => {
          refetchResources();
          queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
        }}
      />
    </div>
  );
}
