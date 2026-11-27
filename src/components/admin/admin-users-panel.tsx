"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Mail,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/providers/toast-provider";
import { formatDate } from "@/lib/utils";
import type { AcademicCatalogData } from "@/hooks/use-academic-catalog";
import type { ContributorApplication, Profile, UserActivityItem } from "@/types/database";

interface AdminUsersResponse {
  users: Profile[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  applications: ContributorApplication[];
  referrals: Array<{
    id: string;
    referral_code_used: string;
    points_awarded: number;
    created_at: string;
    referrer?: { full_name: string; email: string };
    referred_user?: { full_name: string; email: string; college_name: string | null };
  }>;
  stats: {
    todayRegistrations: number;
    weekRegistrations: number;
    suspendedUsers: number;
  };
}

interface AdminUserDetailResponse {
  profile: Profile;
  stats: {
    downloads: number;
    bookmarks: number;
    isOnline: boolean;
    currentPage: string | null;
    lastSeenAt: string | null;
  };
  streak: {
    current_streak: number;
    longest_streak: number;
    weekly_completed_count: number;
  } | null;
  activities: UserActivityItem[];
}

export function AdminUsersPanel({
  catalog,
}: {
  catalog: AcademicCatalogData | undefined;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [userSearch, setUserSearch] = useState("");
  const [userCollegeFilter, setUserCollegeFilter] = useState("");
  const [userBranchFilter, setUserBranchFilter] = useState("");
  const [userYearFilter, setUserYearFilter] = useState("");
  const [userSemesterFilter, setUserSemesterFilter] = useState("");
  const [userStatusFilter, setUserStatusFilter] = useState("");
  const [userProviderFilter, setUserProviderFilter] = useState("");
  const [page, setPage] = useState(1);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [modalTab, setModalTab] = useState<"profile" | "activity">("profile");

  const buildParams = () => {
    const p = new URLSearchParams();
    p.set("page", String(page));
    p.set("pageSize", "15");
    if (userSearch.trim()) p.set("q", userSearch.trim());
    if (userCollegeFilter.trim()) p.set("college", userCollegeFilter.trim());
    if (userBranchFilter) p.set("branchId", userBranchFilter);
    if (userYearFilter) p.set("yearId", userYearFilter);
    if (userSemesterFilter) p.set("semesterId", userSemesterFilter);
    if (userStatusFilter) p.set("status", userStatusFilter);
    if (userProviderFilter) p.set("provider", userProviderFilter);
    return p;
  };

  const { data: usersData, refetch: refetchUsers, isFetching } = useQuery<AdminUsersResponse>({
    queryKey: [
      "admin-users",
      userSearch,
      userCollegeFilter,
      userBranchFilter,
      userYearFilter,
      userSemesterFilter,
      userStatusFilter,
      userProviderFilter,
      page,
    ],
    queryFn: async () => {
      const res = await fetch(`/api/admin/users?${buildParams().toString()}`);
      if (!res.ok) throw new Error("Failed to load users");
      return res.json();
    },
  });

  const { data: userDetail, isLoading: detailLoading } = useQuery<AdminUserDetailResponse>({
    queryKey: ["admin-user-detail", selectedUserId],
    queryFn: async () => {
      const res = await fetch(`/api/admin/users/${selectedUserId}`);
      if (!res.ok) throw new Error("Failed to fetch user detail");
      return res.json();
    },
    enabled: Boolean(selectedUserId),
  });

  const updateUserRole = async (userId: string, role: string) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, role }),
    });
    if (res.ok) {
      toast({ title: "User role updated", variant: "success" });
      refetchUsers();
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    }
  };

  const toggleUserActive = async (userId: string, currentActive: boolean) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, is_active: !currentActive }),
    });
    if (res.ok) {
      toast({
        title: currentActive ? "Account suspended" : "Account reactivated",
        variant: "info",
      });
      refetchUsers();
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    }
  };

  const reviewApplication = async (applicationId: string, action: "approve" | "reject") => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ applicationId, action }),
    });
    if (res.ok) {
      toast({ title: `Application ${action}d`, variant: "success" });
      refetchUsers();
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    }
  };

  const handleExportCsv = () => {
    const p = buildParams();
    p.delete("page");
    p.delete("pageSize");
    p.set("format", "csv");
    window.location.href = `/api/admin/users?${p.toString()}`;
    toast({ title: "Downloading CSV export...", variant: "success" });
  };

  const filteredSemesters = (catalog?.semesters ?? []).filter(
    (s) => !userYearFilter || s.academic_year_id === userYearFilter
  );

  return (
    <div className="space-y-6">
      {/* Top User Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500">Matched Users</p>
          <p className="mt-1 text-2xl font-bold">{usersData?.total ?? 0}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">New Registrations Today</p>
          <p className="mt-1 text-2xl font-bold text-emerald-500">
            {usersData?.stats?.todayRegistrations ?? 0}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Registrations (Last 7 Days)</p>
          <p className="mt-1 text-2xl font-bold text-blue-500">
            {usersData?.stats?.weekRegistrations ?? 0}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Suspended Accounts</p>
          <p className="mt-1 text-2xl font-bold text-rose-500">
            {usersData?.stats?.suspendedUsers ?? 0}
          </p>
        </Card>
      </div>

      {/* Search, Filters & CSV Export */}
      <Card className="relative z-20 space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold">Student & Account Directory</h2>
          <Button size="sm" variant="outline" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5" />
            Export Filtered Users CSV
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={userSearch}
              onChange={(e) => {
                setUserSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, college..."
              className="pl-9"
            />
          </div>
          <Input
            value={userCollegeFilter}
            onChange={(e) => {
              setUserCollegeFilter(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by college..."
          />
          <Select
            value={userBranchFilter}
            onChange={(e) => {
              setUserBranchFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Branches</option>
            {(catalog?.branches ?? []).map((b) => (
              <option key={b.id} value={b.id}>
                {b.short_name}
              </option>
            ))}
          </Select>
          <Select
            value={userYearFilter}
            onChange={(e) => {
              setUserYearFilter(e.target.value);
              setUserSemesterFilter("");
              setPage(1);
            }}
          >
            <option value="">All Academic Years</option>
            {(catalog?.academicYears ?? []).map((y) => (
              <option key={y.id} value={y.id}>
                {y.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            value={userSemesterFilter}
            onChange={(e) => {
              setUserSemesterFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Semesters</option>
            {filteredSemesters.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
          <Select
            value={userStatusFilter}
            onChange={(e) => {
              setUserStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Account Status</option>
            <option value="active">Active Accounts</option>
            <option value="suspended">Suspended Accounts</option>
          </Select>
          <Select
            value={userProviderFilter}
            onChange={(e) => {
              setUserProviderFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Auth Providers</option>
            <option value="email">Email & Password</option>
            <option value="google">Google OAuth</option>
          </Select>
          <Button
            variant="ghost"
            onClick={() => {
              setUserSearch("");
              setUserCollegeFilter("");
              setUserBranchFilter("");
              setUserYearFilter("");
              setUserSemesterFilter("");
              setUserStatusFilter("");
              setUserProviderFilter("");
              setPage(1);
            }}
          >
            Reset User Filters
          </Button>
        </div>
      </Card>

      {/* Searchable & Paginated User Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200/80 bg-slate-100/70 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/70">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">College & Branch</th>
                <th className="px-4 py-3">Year / Sem</th>
                <th className="px-4 py-3">Auth & Verified</th>
                <th className="px-4 py-3">Registered / Last Login</th>
                <th className="px-4 py-3">Status & Role</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
              {(usersData?.users ?? []).map((u) => {
                const initials = u.full_name
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <tr key={u.id} className="hover:bg-slate-100/40 dark:hover:bg-slate-900/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {u.avatar_url ? (
                          <div
                            aria-label={u.full_name}
                            className="h-9 w-9 shrink-0 rounded-full border border-slate-300 bg-cover bg-center dark:border-slate-700"
                            style={{ backgroundImage: `url(${u.avatar_url})` }}
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-xs font-bold text-white">
                            {initials || "ST"}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900 dark:text-white">
                            {u.full_name}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800 dark:text-slate-200">
                        {u.college_name || "College not set"}
                      </p>
                      <p className="text-[11px] text-blue-500">
                        {u.branch?.short_name || "No branch"} · {u.points ?? 0} pts
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <p>{u.academic_year?.name || "—"}</p>
                      <p className="text-[11px] text-slate-500">{u.semester?.name || "—"}</p>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <Badge
                          variant={u.auth_provider === "google" ? "warning" : "neutral"}
                        >
                          {u.auth_provider === "google" ? "Google OAuth" : "Email Auth"}
                        </Badge>
                        <span className="flex items-center gap-1 text-[11px] text-slate-500">
                          {u.email_verified !== false ? (
                            <>
                              <CheckCircle2 className="h-3 w-3 text-emerald-500" /> Verified
                            </>
                          ) : (
                            <>
                              <Mail className="h-3 w-3 text-amber-500" /> Unverified
                            </>
                          )}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <p className="text-slate-700 dark:text-slate-300">
                        Joined: {formatDate(u.created_at)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Login:{" "}
                        {u.last_login_at || u.last_active_at
                          ? formatDate(u.last_login_at || u.last_active_at || u.created_at)
                          : "—"}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1.5">
                        <Badge variant={u.is_active ? "success" : "danger"}>
                          {u.is_active ? "Active" : "Suspended"}
                        </Badge>
                        <Select
                          value={u.role}
                          onChange={(e) => updateUserRole(u.id, e.target.value)}
                          className="h-7 w-28 text-[11px]"
                        >
                          <option value="student">Student</option>
                          <option value="contributor">Contributor</option>
                          <option value="admin">Admin</option>
                        </Select>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-right">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedUserId(u.id);
                            setModalTab("profile");
                          }}
                        >
                          <Eye className="h-3 w-3" />
                          View
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedUserId(u.id);
                            setModalTab("activity");
                          }}
                        >
                          <Activity className="h-3 w-3" />
                          Activity
                        </Button>
                        <Button
                          size="sm"
                          variant={u.is_active ? "destructive" : "default"}
                          onClick={() => toggleUserActive(u.id, u.is_active)}
                        >
                          {u.is_active ? (
                            <>
                              <UserX className="h-3 w-3" /> Suspend
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3 w-3" /> Reactivate
                            </>
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {(usersData?.users ?? []).length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    {isFetching ? "Loading user records..." : "No matching users found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-200/70 px-4 py-3 text-xs dark:border-slate-800">
          <span className="text-slate-500">
            Page {usersData?.page ?? 1} of {usersData?.totalPages ?? 1} ({usersData?.total ?? 0} total users)
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={(usersData?.page ?? 1) <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={(usersData?.page ?? 1) >= (usersData?.totalPages ?? 1)}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      {/* Contributor Applications & Referral Monitor */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3 p-5">
          <h2 className="text-base font-bold">Contributor Applications</h2>
          {(usersData?.applications ?? []).length === 0 ? (
            <p className="text-xs text-slate-500">No applications yet.</p>
          ) : (
            usersData?.applications.map((app) => (
              <div
                key={app.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 p-3 dark:border-slate-800 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-semibold">
                    {app.applicant?.full_name} ({app.applicant?.email})
                  </p>
                  <p className="text-xs text-slate-500">{app.motivation}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge>{app.status}</Badge>
                  {app.status === "pending" && (
                    <>
                      <Button size="sm" onClick={() => reviewApplication(app.id, "approve")}>
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => reviewApplication(app.id, "reject")}
                      >
                        Reject
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </Card>

        <Card className="space-y-3 p-5">
          <h2 className="text-base font-bold">Referral Activity Monitor</h2>
          {(usersData?.referrals ?? []).length === 0 ? (
            <p className="text-xs text-slate-500">No referrals recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {usersData?.referrals.map((ref) => (
                <div
                  key={ref.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200/80 p-3 text-xs dark:border-slate-800 sm:flex-row sm:items-center"
                >
                  <span>
                    <strong>{ref.referrer?.full_name}</strong> ({ref.referral_code_used}) invited{" "}
                    <strong>{ref.referred_user?.full_name}</strong> ({ref.referred_user?.email})
                  </span>
                  <Badge variant="success">+{ref.points_awarded} pts</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* View User & Activity Detail Modal */}
      <Modal
        open={Boolean(selectedUserId)}
        onClose={() => setSelectedUserId(null)}
        title={userDetail?.profile?.full_name || "Student Account Inspector"}
        description={userDetail?.profile?.email || "Detailed profile and activity telemetry"}
      >
        {detailLoading || !userDetail ? (
          <p className="py-8 text-center text-xs text-slate-500">Loading student telemetry...</p>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={modalTab === "profile" ? "default" : "outline"}
                  onClick={() => setModalTab("profile")}
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Profile Details
                </Button>
                <Button
                  size="sm"
                  variant={modalTab === "activity" ? "default" : "outline"}
                  onClick={() => setModalTab("activity")}
                >
                  <Activity className="h-3.5 w-3.5" /> Activity ({userDetail.activities.length})
                </Button>
              </div>
              <Badge variant={userDetail.stats.isOnline ? "success" : "neutral"}>
                {userDetail.stats.isOnline
                  ? `Online (${userDetail.stats.currentPage || "/dashboard"})`
                  : "Offline"}
              </Badge>
            </div>

            {modalTab === "profile" ? (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                    <p className="text-slate-500">Downloads</p>
                    <p className="mt-1 text-lg font-bold">{userDetail.stats.downloads}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                    <p className="text-slate-500">Bookmarks</p>
                    <p className="mt-1 text-lg font-bold">{userDetail.stats.bookmarks}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                    <p className="text-slate-500">Streak</p>
                    <p className="mt-1 text-lg font-bold text-amber-500">
                      {userDetail.streak?.current_streak ?? 0}d
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                    <p className="text-slate-500">Points</p>
                    <p className="mt-1 text-lg font-bold text-blue-500">
                      {userDetail.profile.points ?? 0}
                    </p>
                  </div>
                </div>

                <div className="grid gap-2 rounded-xl border border-slate-200 p-4 dark:border-slate-800 sm:grid-cols-2">
                  <div>
                    <span className="text-slate-500">User ID:</span>{" "}
                    <code className="text-[11px]">{userDetail.profile.id}</code>
                  </div>
                  <div>
                    <span className="text-slate-500">Provider:</span>{" "}
                    <strong>{userDetail.profile.auth_provider || "email"}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">College:</span>{" "}
                    <strong>{userDetail.profile.college_name || "—"}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">University:</span>{" "}
                    <strong>{userDetail.profile.university || "—"}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Branch:</span>{" "}
                    <strong>{userDetail.profile.branch?.name || "—"}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Year & Sem:</span>{" "}
                    <strong>
                      {userDetail.profile.academic_year?.name || "—"} ·{" "}
                      {userDetail.profile.semester?.name || "—"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Registered:</span>{" "}
                    <strong>{formatDate(userDetail.profile.created_at)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Last Login:</span>{" "}
                    <strong>
                      {userDetail.profile.last_login_at
                        ? formatDate(userDetail.profile.last_login_at)
                        : "—"}
                    </strong>
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                {userDetail.activities.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    No activity events logged for this user yet.
                  </p>
                ) : (
                  userDetail.activities.map((act) => (
                    <div
                      key={act.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 px-3 py-2 text-xs dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge variant="neutral">{act.activity_type}</Badge>
                          <span className="truncate font-medium">{act.title}</span>
                        </div>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 text-[11px] text-slate-500">
                        <Clock className="h-3 w-3" />
                        {formatDate(act.created_at)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
