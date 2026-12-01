"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Bot,
  ClipboardList,
  Download,
  Eye,
  FileQuestion,
  Flame,
  Gift,
  GraduationCap,
  ListChecks,
  Megaphone,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/ui/user-avatar";
import { formatDate, formatRelativeTime } from "@/lib/utils";
import type { AnnouncementItem, Profile, ResourceItem, Subject } from "@/types/database";

interface DashboardPayload {
  profile: Profile;
  recentlyViewed: Array<{ viewed_at: string; resource: ResourceItem }>;
  recentlyUploaded: ResourceItem[];
  savedResources: Array<{ created_at: string; collection_name: string; resource: ResourceItem }>;
  downloadHistory: Array<{ id: string; downloaded_at: string; resource: ResourceItem }>;
  bookmarkedSubjects: Array<{ id: string; subject: Subject }>;
  announcements: AnnouncementItem[];
  recommendations: ResourceItem[];
}

export default function DashboardPage() {
  const { data, isLoading, error } = useQuery<DashboardPayload>({
    queryKey: ["student-dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard");
      if (!res.ok) throw new Error("Unable to load dashboard");
      return res.json();
    },
  });

  const { data: engagement } = useQuery<{
    streak?: { current_streak: number; weekly_completed_count: number } | null;
    achievements?: Array<{ id: string }>;
  }>({
    queryKey: ["dashboard-engagement"],
    queryFn: () => fetch("/api/engagement").then((r) => r.json()),
  });

  const quickActions = [
    { label: "Explore Notes", href: "/notes", icon: BookOpen, color: "text-blue-500" },
    { label: "Find PYQs", href: "/pyqs", icon: FileQuestion, color: "text-violet-500" },
    { label: "Community Q&A", href: "/community", icon: Users, color: "text-emerald-500" },
    { label: "Daily Quiz", href: "/challenges", icon: Trophy, color: "text-amber-500" },
    { label: "Ask AI Assistant", href: "/ai-assistant", icon: Bot, color: "text-sky-400" },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm font-medium">Please sign in to access your Student Dashboard.</p>
        <Link href="/login" className="mt-3 inline-block">
          <Button>Sign In</Button>
        </Link>
      </Card>
    );
  }

  const { profile } = data;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card className="relative overflow-hidden border-blue-500/25 bg-gradient-to-br from-blue-950/60 via-slate-900 to-violet-950/60 p-6 text-white">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <Link href="/profile" title="View or change profile photo" className="shrink-0 transition hover:scale-105">
              <UserAvatar
                name={profile.full_name}
                avatarUrl={profile.avatar_url}
                size="lg"
                className="ring-2 ring-blue-400/40"
              />
            </Link>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{profile.branch?.short_name || "B.Tech"}</Badge>
                <Badge variant="violet">{profile.academic_year?.name || "Academic Year"}</Badge>
                <Badge variant="success">{profile.semester?.name || "Semester"}</Badge>
              </div>
              <h1 className="text-2xl font-bold sm:text-3xl">
                Welcome back, {profile.full_name}
              </h1>
              <p className="text-xs text-slate-300 sm:text-sm">
                {profile.college_name || "Engineering Student"} · {profile.university || "AKTU"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link href="/profile">
              <Button variant="secondary" size="sm">Edit Profile</Button>
            </Link>
            <Link href="/ai-assistant">
              <Button size="sm">
                <Sparkles className="h-4 w-4" /> AI Exam Prep
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {quickActions.map((qa) => {
          const Icon = qa.icon;
          return (
            <Link key={qa.href} href={qa.href}>
              <Card className="flex items-center gap-3 p-4 hover:border-blue-500/40">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-900">
                  <Icon className={`h-5 w-5 ${qa.color}`} />
                </div>
                <span className="text-xs font-semibold sm:text-sm">{qa.label}</span>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Activity & Growth Stats */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-6">
        <Card className="p-4">
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <Flame className="h-3.5 w-3.5 text-amber-400" /> Streak
          </p>
          <p className="mt-1 text-2xl font-bold">
            {engagement?.streak?.current_streak ?? 0}d
          </p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-violet-400" /> Points
          </p>
          <p className="mt-1 text-2xl font-bold">{profile.points ?? 0}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Recently Viewed</p>
          <p className="mt-1 text-2xl font-bold">{data.recentlyViewed.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Saved Bookmarks</p>
          <p className="mt-1 text-2xl font-bold">{data.savedResources.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Downloads</p>
          <p className="mt-1 text-2xl font-bold">{data.downloadHistory.length}</p>
        </Card>
        <Link href="/referrals">
          <Card className="h-full p-4 hover:border-blue-500/40">
            <p className="flex items-center gap-1 text-xs text-slate-500">
              <Gift className="h-3.5 w-3.5 text-blue-400" /> Referrals
            </p>
            <p className="mt-1 text-sm font-bold text-blue-500">Invite & Earn →</p>
          </Card>
        </Link>
      </div>

      {/* Announcements */}
      {data.announcements.length > 0 && (
        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Megaphone className="h-4 w-4 text-amber-400" /> Campus & Platform Announcements
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {data.announcements.map((a) => (
              <div
                key={a.id}
                className="rounded-xl border border-slate-200/80 p-3 dark:border-slate-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{a.title}</p>
                  <Badge variant={a.priority === "urgent" ? "danger" : "default"}>
                    {a.priority}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{a.content}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Main Two-Column Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recommended for Semester */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Sparkles className="h-4 w-4 text-blue-500" /> Recommended for You
            </h2>
            <Link href="/notes" className="text-xs font-semibold text-blue-500 hover:underline">
              Explore all →
            </Link>
          </div>
          {data.recommendations.length > 0 ? (
            <div className="space-y-2.5">
              {data.recommendations.map((item) => (
                <Link
                  key={item.id}
                  href={`/notes?q=${encodeURIComponent(item.title)}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200/70 p-3 hover:border-blue-500/40 dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{item.title}</p>
                    <p className="text-xs text-slate-500">
                      {item.subject?.code} · {item.category?.name}
                    </p>
                  </div>
                  <Badge>{item.download_count} dl</Badge>
                </Link>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-xs text-slate-500">
              Recommendations appear once resources for your branch and semester are uploaded.
            </p>
          )}
        </Card>

        {/* Recently Uploaded Notes */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <BookOpen className="h-4 w-4 text-violet-500" /> Recently Uploaded
            </h2>
            <Link href="/notes" className="text-xs font-semibold text-blue-500 hover:underline">
              View Notes →
            </Link>
          </div>
          {data.recentlyUploaded.length > 0 ? (
            <div className="space-y-2.5">
              {data.recentlyUploaded.map((item) => (
                <Link
                  key={item.id}
                  href={`/notes?q=${encodeURIComponent(item.title)}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200/70 p-3 hover:border-blue-500/40 dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{item.title}</p>
                    <p className="text-xs text-slate-500">
                      {item.subject?.code} · {formatDate(item.created_at)}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                </Link>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-xs text-slate-500">
              No resources uploaded yet.
            </p>
          )}
        </Card>

        {/* Recently Viewed */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Eye className="h-4 w-4 text-emerald-500" /> Recently Viewed
            </h2>
          </div>
          {data.recentlyViewed.length > 0 ? (
            <div className="space-y-2.5">
              {data.recentlyViewed.map((v, i) => (
                <div
                  key={`${v.resource?.id || i}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200/70 p-3 dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{v.resource?.title}</p>
                    <p className="text-xs text-slate-500">
                      Viewed {formatRelativeTime(v.viewed_at)}
                    </p>
                  </div>
                  <Badge variant="neutral">{v.resource?.subject?.code}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-xs text-slate-500">
              Resources you preview will appear here for quick continuation.
            </p>
          )}
        </Card>

        {/* Saved Bookmarks & Download History */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Bookmark className="h-4 w-4 text-blue-500" /> Saved & Downloads
            </h2>
            <div className="flex gap-3 text-xs font-semibold text-blue-500">
              <Link href="/bookmarks" className="hover:underline">Bookmarks</Link>
              <Link href="/downloads" className="hover:underline">Downloads</Link>
            </div>
          </div>
          {data.savedResources.length > 0 || data.downloadHistory.length > 0 ? (
            <div className="space-y-2.5">
              {data.savedResources.slice(0, 3).map((b, i) => (
                <div
                  key={`b-${i}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200/70 p-3 dark:border-slate-800"
                >
                  <span className="truncate text-sm font-medium">{b.resource?.title}</span>
                  <Badge>{b.collection_name}</Badge>
                </div>
              ))}
              {data.downloadHistory.slice(0, 3).map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200/70 p-3 dark:border-slate-800"
                >
                  <span className="flex items-center gap-2 truncate text-sm font-medium">
                    <Download className="h-3.5 w-3.5 text-emerald-500" />
                    {d.resource?.title}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {formatRelativeTime(d.downloaded_at)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-xs text-slate-500">
              Bookmark notes or download PYQs to track them here.
            </p>
          )}
        </Card>
      </div>

      {/* Bookmarked Subjects */}
      {data.bookmarkedSubjects.length > 0 && (
        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
            <GraduationCap className="h-4 w-4 text-violet-500" /> Bookmarked Subjects
          </h2>
          <div className="flex flex-wrap gap-2">
            {data.bookmarkedSubjects.map((sb) => (
              <Link key={sb.id} href={`/syllabus?subjectId=${sb.subject?.id}`}>
                <Badge className="px-3 py-1.5 text-xs hover:bg-blue-500/20">
                  {sb.subject?.code} · {sb.subject?.name}
                </Badge>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
