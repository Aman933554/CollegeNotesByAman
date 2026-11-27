"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, Bookmark, Calendar, Download, Flame, Save, Sparkles, UploadCloud } from "lucide-react";
import { useAuthProfile } from "@/hooks/use-auth-profile";
import { useAcademicCatalog } from "@/hooks/use-academic-catalog";
import { useToast } from "@/components/providers/toast-provider";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatDate, formatRelativeTime } from "@/lib/utils";
import type {
  ContributorApplication,
  Profile,
  UserAchievement,
  UserActivityItem,
  UserStreak,
} from "@/types/database";

interface FullProfileResponse {
  profile: Profile;
  stats?: { totalDownloads: number; totalBookmarks: number };
  streak?: UserStreak | null;
  achievements?: UserAchievement[];
  interests?: string[];
  activity?: UserActivityItem[];
}

export default function ProfilePage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { authenticated, isLoading: authLoading } = useAuthProfile();
  const { data: catalog } = useAcademicCatalog();

  const { data: fullData, isLoading } = useQuery<FullProfileResponse>({
    queryKey: ["full-profile"],
    queryFn: () => fetch("/api/profile").then((r) => r.json()),
    enabled: authenticated,
  });

  const profile = fullData?.profile ?? null;

  const [draft, setDraft] = useState<
    Partial<{
      full_name: string;
      college_name: string;
      university: string;
      state: string;
      avatar_url: string;
      branch_id: string;
      academic_year_id: string;
      semester_id: string;
      enrollment_number: string;
      bio: string;
      weekly_goal_target: number;
    }>
  >({});

  const form = {
    full_name: draft.full_name ?? profile?.full_name ?? "",
    college_name: draft.college_name ?? profile?.college_name ?? "",
    university: draft.university ?? profile?.university ?? "AKTU",
    state: draft.state ?? profile?.state ?? "",
    avatar_url: draft.avatar_url ?? profile?.avatar_url ?? "",
    branch_id: draft.branch_id ?? profile?.branch_id ?? "",
    academic_year_id: draft.academic_year_id ?? profile?.academic_year_id ?? "",
    semester_id: draft.semester_id ?? profile?.semester_id ?? "",
    enrollment_number: draft.enrollment_number ?? profile?.enrollment_number ?? "",
    bio: draft.bio ?? profile?.bio ?? "",
    weekly_goal_target: draft.weekly_goal_target ?? profile?.weekly_goal_target ?? 5,
  };

  const setForm = (next: typeof form) => setDraft(next);
  const [saving, setSaving] = useState(false);

  const [motivation, setMotivation] = useState("");
  const [sampleUrl, setSampleUrl] = useState("");
  const [applying, setApplying] = useState(false);

  const { data: contribData, refetch: refetchContrib } = useQuery<{
    application: ContributorApplication | null;
  }>({
    queryKey: ["my-contributor-app"],
    queryFn: () => fetch("/api/contributor").then((r) => r.json()),
    enabled: authenticated,
  });

  const filteredSemesters = useMemo(() => {
    const sems = catalog?.semesters ?? [];
    return form.academic_year_id
      ? sems.filter((s) => s.academic_year_id === form.academic_year_id)
      : sems;
  }, [catalog?.semesters, form.academic_year_id]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          branch_id: form.branch_id || null,
          academic_year_id: form.academic_year_id || null,
          semester_id: form.semester_id || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Update failed", description: json.error, variant: "error" });
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["auth-profile"] });
      queryClient.invalidateQueries({ queryKey: ["full-profile"] });
      toast({ title: "Profile updated!", variant: "success" });
    } finally {
      setSaving(false);
    }
  };

  const handleApplyContributor = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplying(true);
    try {
      const res = await fetch("/api/contributor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          college_name: form.college_name || "B.Tech College",
          branch_id: form.branch_id || null,
          semester_id: form.semester_id || null,
          motivation,
          sample_work_url: sampleUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Application failed", description: json.error, variant: "error" });
        return;
      }
      toast({
        title: "Contributor Application Submitted!",
        description: "Admins will review your request soon.",
        variant: "success",
      });
      refetchContrib();
    } finally {
      setApplying(false);
    }
  };

  if (authLoading || isLoading) {
    return <Card className="p-8 text-center text-sm text-slate-500">Loading profile...</Card>;
  }

  if (!authenticated || !profile) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm font-medium">Sign in to manage your student profile.</p>
        <Link href="/login" className="mt-3 inline-block">
          <Button>Sign In</Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Profile Header Card */}
      <Card className="p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatar_url}
              alt={profile.full_name}
              className="h-16 w-16 rounded-2xl object-cover border border-blue-500/40"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-xl font-bold text-white">
              {profile.full_name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold sm:text-2xl">{profile.full_name}</h1>
              <Badge variant="violet" className="uppercase">{profile.role}</Badge>
            </div>
            <p className="text-xs text-slate-500">
              {profile.college_name || "B.Tech Student"} · {profile.university || "AKTU"}{" "}
              {profile.state ? `· ${profile.state}` : ""}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
              <Calendar className="h-3.5 w-3.5" /> Joined {formatDate(profile.created_at)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/onboarding">
            <Button size="sm" variant="outline">Re-run Onboarding</Button>
          </Link>
          <Link href="/referrals">
            <Button size="sm">Referral Code: {profile.referral_code || "View"}</Button>
          </Link>
        </div>
      </Card>

      {/* Stats Strip */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-violet-400" /> StudyVerse Points
          </p>
          <p className="mt-1 text-2xl font-bold">{profile.points ?? 0}</p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <Flame className="h-3.5 w-3.5 text-amber-400" /> Learning Streak
          </p>
          <p className="mt-1 text-2xl font-bold">
            {fullData?.streak?.current_streak ?? 0} Days
          </p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <Download className="h-3.5 w-3.5 text-blue-400" /> Total Downloads
          </p>
          <p className="mt-1 text-2xl font-bold">{fullData?.stats?.totalDownloads ?? 0}</p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <Bookmark className="h-3.5 w-3.5 text-emerald-400" /> Saved Resources
          </p>
          <p className="mt-1 text-2xl font-bold">{fullData?.stats?.totalBookmarks ?? 0}</p>
        </Card>
      </div>

      {/* Edit Profile Form */}
      <Card className="p-6">
        <h2 className="mb-4 text-base font-bold">Edit Personal & Academic Details</h2>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Full Name</label>
              <Input
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Profile Picture URL (optional)</label>
              <Input
                value={form.avatar_url}
                onChange={(e) => setForm({ ...form, avatar_url: e.target.value })}
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">College Name</label>
              <Input
                value={form.college_name}
                onChange={(e) => setForm({ ...form, college_name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium">University</label>
                <Input
                  value={form.university}
                  onChange={(e) => setForm({ ...form, university: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">State</label>
                <Input
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Branch</label>
              <Select
                value={form.branch_id}
                onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
              >
                <option value="">Select Branch</option>
                {(catalog?.branches ?? []).map((b) => (
                  <option key={b.id} value={b.id}>{b.short_name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Academic Year</label>
              <Select
                value={form.academic_year_id}
                onChange={(e) =>
                  setForm({ ...form, academic_year_id: e.target.value, semester_id: "" })
                }
              >
                <option value="">Select Year</option>
                {(catalog?.academicYears ?? []).map((y) => (
                  <option key={y.id} value={y.id}>{y.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Current Semester</label>
              <Select
                value={form.semester_id}
                onChange={(e) => setForm({ ...form, semester_id: e.target.value })}
              >
                <option value="">Select Semester</option>
                {filteredSemesters.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Enrollment / Roll No.</label>
              <Input
                value={form.enrollment_number}
                onChange={(e) => setForm({ ...form, enrollment_number: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Weekly Learning Goal (sessions)</label>
              <Input
                type="number"
                min={1}
                max={30}
                value={form.weekly_goal_target}
                onChange={(e) =>
                  setForm({ ...form, weekly_goal_target: Number(e.target.value) || 5 })
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Bio</label>
              <Input
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Interests, target exams, projects..."
              />
            </div>
          </div>

          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Profile"}
          </Button>
        </form>
      </Card>

      {/* Interests, Achievements & Activity History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-bold">Learning Interests & Badges</h2>
          {(fullData?.interests ?? []).length > 0 && (
            <div className="flex flex-wrap gap-2">
              {fullData?.interests?.map((intItem) => (
                <Badge key={intItem}>{intItem}</Badge>
              ))}
            </div>
          )}
          <div className="space-y-2">
            {(fullData?.achievements ?? []).map((b) => (
              <div
                key={b.id}
                className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3"
              >
                <p className="text-xs font-bold text-emerald-400">{b.badge_name}</p>
                <p className="text-[11px] text-slate-400">{b.badge_description}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="text-base font-bold">Recent Activity History</h2>
          {(fullData?.activity ?? []).length === 0 ? (
            <p className="text-xs text-slate-500">
              Your learning actions, quizzes, and community posts will appear here.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {fullData?.activity?.map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200/70 p-2.5 text-xs dark:border-slate-800"
                >
                  <div>
                    <p className="font-medium">{act.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {formatRelativeTime(act.created_at)}
                    </p>
                  </div>
                  {act.points_earned > 0 && (
                    <Badge variant="success">+{act.points_earned} pts</Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Contributor Application Section */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-blue-500" />
            <h2 className="text-lg font-bold">Content Contributor Program</h2>
          </div>
          {profile.role !== "student" && (
            <Link href="/contributor">
              <Button size="sm">
                <UploadCloud className="h-4 w-4" /> Open Contributor Studio
              </Button>
            </Link>
          )}
        </div>

        {profile.role === "student" ? (
          contribData?.application ? (
            <div className="rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Application Status</span>
                <Badge
                  variant={
                    contribData.application.status === "approved"
                      ? "success"
                      : contribData.application.status === "rejected"
                      ? "danger"
                      : "warning"
                  }
                >
                  {contribData.application.status}
                </Badge>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {contribData.application.motivation}
              </p>
            </div>
          ) : (
            <form onSubmit={handleApplyContributor} className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Help fellow B.Tech students by uploading high-quality handwritten notes, solved assignments, and PYQ papers.
              </p>
              <Textarea
                required
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
                placeholder="Tell us which subjects/semesters you want to contribute notes or PYQs for..."
              />
              <Input
                value={sampleUrl}
                onChange={(e) => setSampleUrl(e.target.value)}
                placeholder="Optional link to sample notes or GitHub portfolio (https://...)"
              />
              <Button type="submit" disabled={applying}>
                {applying ? "Submitting..." : "Apply as Contributor"}
              </Button>
            </form>
          )
        ) : (
          <p className="text-xs text-emerald-500">
            Your account has {profile.role} privileges to upload and manage study materials.
          </p>
        )}
      </Card>
    </div>
  );
}
