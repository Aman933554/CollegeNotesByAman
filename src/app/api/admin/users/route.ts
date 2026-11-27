import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiRole } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb, hydrateLocalProfile } from "@/lib/local-db";
import type { Profile } from "@/types/database";

function csvCell(val: unknown): string {
  const str = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function usersToCsv(users: Profile[]): string {
  const header = [
    "User ID",
    "Full Name",
    "Email",
    "Role",
    "Auth Provider",
    "Email Verified",
    "Account Status",
    "College",
    "University",
    "State",
    "Branch",
    "Academic Year",
    "Semester",
    "Points",
    "Registration Date",
    "Last Login",
  ]
    .map(csvCell)
    .join(",");

  const rows = users.map((u) =>
    [
      u.id,
      u.full_name,
      u.email,
      u.role,
      u.auth_provider || "email",
      u.email_verified ? "Verified" : "Pending",
      u.is_active ? "Active" : "Suspended",
      u.college_name || "",
      u.university || "",
      u.state || "",
      u.branch?.short_name || u.branch?.name || "",
      u.academic_year?.name || "",
      u.semester?.name || "",
      u.points ?? 0,
      u.created_at,
      u.last_login_at || u.last_active_at || "",
    ]
      .map(csvCell)
      .join(",")
  );

  return [header, ...rows].join("\n");
}

export async function GET(request: Request) {
  const auth = await requireApiRole(["admin"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  const branchId = searchParams.get("branchId");
  const yearId = searchParams.get("yearId");
  const semesterId = searchParams.get("semesterId");
  const college = searchParams.get("college")?.trim();
  const statusFilter = searchParams.get("status"); // active | suspended
  const providerFilter = searchParams.get("provider"); // email | google
  const format = searchParams.get("format"); // csv
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") || 15)));

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const conds = ["1=1"];
    const args: Array<string | number> = [];

    if (q) {
      conds.push(
        "(LOWER(full_name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(COALESCE(college_name,'')) LIKE ?)"
      );
      const ql = `%${q.toLowerCase()}%`;
      args.push(ql, ql, ql);
    }
    if (branchId) {
      conds.push("branch_id = ?");
      args.push(branchId);
    }
    if (yearId) {
      conds.push("academic_year_id = ?");
      args.push(yearId);
    }
    if (semesterId) {
      conds.push("semester_id = ?");
      args.push(semesterId);
    }
    if (college) {
      conds.push("LOWER(COALESCE(college_name,'')) LIKE ?");
      args.push(`%${college.toLowerCase()}%`);
    }
    if (statusFilter === "active") {
      conds.push("is_active = 1");
    } else if (statusFilter === "suspended") {
      conds.push("is_active = 0");
    }
    if (providerFilter === "google" || providerFilter === "email") {
      conds.push("LOWER(COALESCE(auth_provider,'email')) = ?");
      args.push(providerFilter);
    }

    const whereClause = conds.join(" AND ");
    const totalRow = db
      .prepare(`SELECT COUNT(*) as cnt FROM profiles WHERE ${whereClause}`)
      .get(...args) as { cnt: number };
    const total = Number(totalRow?.cnt ?? 0);

    if (format === "csv") {
      const exportRows = db
        .prepare(`SELECT * FROM profiles WHERE ${whereClause} ORDER BY created_at DESC LIMIT 2000`)
        .all(...args) as Array<Record<string, unknown>>;
      const hydrated = exportRows
        .map((u) => hydrateLocalProfile(u))
        .filter(Boolean) as Profile[];
      const csv = usersToCsv(hydrated);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="studyverse-users-${new Date()
            .toISOString()
            .slice(0, 10)}.csv"`,
        },
      });
    }

    const offset = (page - 1) * pageSize;
    const userRows = db
      .prepare(
        `SELECT * FROM profiles WHERE ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`
      )
      .all(...args, pageSize, offset) as Array<Record<string, unknown>>;

    const apps = db
      .prepare(
        `SELECT a.*, p.full_name, p.email, p.college_name as u_college
         FROM contributor_applications a LEFT JOIN profiles p ON a.user_id = p.id
         ORDER BY a.created_at DESC LIMIT 50`
      )
      .all() as Array<Record<string, unknown>>;

    const referrals = db
      .prepare(
        `SELECT r.*, p1.full_name as r_name, p1.email as r_email, p1.referral_code as r_code,
                p2.full_name as d_name, p2.email as d_email, p2.college_name as d_college
         FROM referrals r
         LEFT JOIN profiles p1 ON r.referrer_id = p1.id
         LEFT JOIN profiles p2 ON r.referred_user_id = p2.id
         ORDER BY r.created_at DESC LIMIT 50`
      )
      .all() as Array<Record<string, unknown>>;

    const todayIso = new Date(new Date().setUTCHours(0, 0, 0, 0)).toISOString();
    const weekIso = new Date(Date.now() - 7 * 86400000).toISOString();

    const todayReg = (
      db.prepare("SELECT COUNT(*) as cnt FROM profiles WHERE created_at >= ?").get(todayIso) as {
        cnt: number;
      }
    ).cnt;
    const weekReg = (
      db.prepare("SELECT COUNT(*) as cnt FROM profiles WHERE created_at >= ?").get(weekIso) as {
        cnt: number;
      }
    ).cnt;
    const suspended = (
      db.prepare("SELECT COUNT(*) as cnt FROM profiles WHERE is_active = 0").get() as {
        cnt: number;
      }
    ).cnt;

    return NextResponse.json({
      users: userRows.map((u) => hydrateLocalProfile(u)),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      applications: apps.map((a) => ({
        ...a,
        applicant: {
          id: a.user_id,
          full_name: a.full_name,
          email: a.email,
          college_name: a.u_college,
        },
      })),
      referrals: referrals.map((r) => ({
        ...r,
        referrer: { full_name: r.r_name, email: r.r_email, referral_code: r.r_code },
        referred_user: { full_name: r.d_name, email: r.d_email, college_name: r.d_college },
      })),
      stats: {
        todayRegistrations: todayReg,
        weekRegistrations: weekReg,
        suspendedUsers: suspended,
      },
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  let usersQuery = supabase
    .from("profiles")
    .select(
      "*, branch:branches(id,code,short_name), academic_year:academic_years(id,year_number,name), semester:semesters(id,semester_number,name)",
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (q) {
    usersQuery = usersQuery.or(
      `full_name.ilike.%${q}%,email.ilike.%${q}%,college_name.ilike.%${q}%`
    );
  }
  if (branchId) usersQuery = usersQuery.eq("branch_id", branchId);
  if (yearId) usersQuery = usersQuery.eq("academic_year_id", yearId);
  if (semesterId) usersQuery = usersQuery.eq("semester_id", semesterId);
  if (college) usersQuery = usersQuery.ilike("college_name", `%${college}%`);
  if (statusFilter === "active") usersQuery = usersQuery.eq("is_active", true);
  if (statusFilter === "suspended") usersQuery = usersQuery.eq("is_active", false);
  if (providerFilter === "google" || providerFilter === "email") {
    usersQuery = usersQuery.eq("auth_provider", providerFilter);
  }

  if (format === "csv") {
    const { data: exportData } = await usersQuery.limit(2000);
    const csv = usersToCsv((exportData ?? []) as Profile[]);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="studyverse-users-${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
      },
    });
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const todayIso = new Date(new Date().setUTCHours(0, 0, 0, 0)).toISOString();
  const weekIso = new Date(Date.now() - 7 * 86400000).toISOString();

  const [usersRes, appsRes, referralsRes, todayRegRes, weekRegRes, suspendedRes] =
    await Promise.all([
      usersQuery.range(from, to),
      supabase
        .from("contributor_applications")
        .select(
          "*, applicant:profiles!contributor_applications_user_id_fkey(id,full_name,email,college_name)"
        )
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("referrals")
        .select(
          `*,
          referrer:profiles!referrals_referrer_id_fkey(id,full_name,email,referral_code),
          referred_user:profiles!referrals_referred_user_id_fkey(id,full_name,email,college_name)`
        )
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .gte("created_at", todayIso),
      supabase
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .gte("created_at", weekIso),
      supabase
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("is_active", false),
    ]);

  const total = usersRes.count ?? 0;

  return NextResponse.json({
    users: usersRes.data ?? [],
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    applications: appsRes.data ?? [],
    referrals: referralsRes.data ?? [],
    stats: {
      todayRegistrations: todayRegRes.count ?? 0,
      weekRegistrations: weekRegRes.count ?? 0,
      suspendedUsers: suspendedRes.count ?? 0,
    },
  });
}

export async function PATCH(request: Request) {
  const auth = await requireApiRole(["admin"]);
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const now = new Date().toISOString();

    if (body.applicationId && ["approve", "reject"].includes(body.action)) {
      const status = body.action === "approve" ? "approved" : "rejected";
      db.prepare(
        "UPDATE contributor_applications SET status = ?, reviewer_notes = ? WHERE id = ?"
      ).run(status, body.notes || null, body.applicationId);

      const app = db
        .prepare("SELECT * FROM contributor_applications WHERE id = ?")
        .get(body.applicationId) as Record<string, unknown> | undefined;

      if (body.action === "approve" && app?.user_id) {
        db.prepare("UPDATE profiles SET role = 'contributor', updated_at = ? WHERE id = ?").run(
          now,
          String(app.user_id)
        );
        db.prepare(
          "INSERT INTO notifications (id, user_id, title, message, type, link_url, is_read, created_at) VALUES (?, ?, 'Contributor Access Approved!', 'You can now upload Notes, PYQs, and Assignments via Contributor Studio.', 'approval', '/contributor', 0, ?)"
        ).run(randomUUID(), String(app.user_id), now);
      }
      return NextResponse.json({ application: app });
    }

    if (body.userId) {
      if (body.role && ["student", "contributor", "admin"].includes(body.role)) {
        db.prepare("UPDATE profiles SET role = ?, updated_at = ? WHERE id = ?").run(
          body.role,
          now,
          body.userId
        );
      }
      if (typeof body.is_active === "boolean") {
        db.prepare("UPDATE profiles SET is_active = ?, updated_at = ? WHERE id = ?").run(
          body.is_active ? 1 : 0,
          now,
          body.userId
        );
        if (!body.is_active) {
          db.prepare("DELETE FROM user_sessions WHERE user_id = ?").run(body.userId);
        }
      }
      const user = db.prepare("SELECT * FROM profiles WHERE id = ?").get(body.userId) as Record<
        string,
        unknown
      >;
      return NextResponse.json({ user: hydrateLocalProfile(user) });
    }

    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  if (body.applicationId && ["approve", "reject"].includes(body.action)) {
    const status = body.action === "approve" ? "approved" : "rejected";
    const { data: app, error } = await supabase
      .from("contributor_applications")
      .update({
        status,
        reviewer_notes: body.notes || null,
        reviewed_by: auth.ctx.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", body.applicationId)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (body.action === "approve" && app?.user_id) {
      const { data: contribRole } = await supabase
        .from("roles")
        .select("id")
        .eq("name", "contributor")
        .single();

      await Promise.all([
        supabase
          .from("profiles")
          .update({ role: "contributor", role_id: contribRole?.id ?? null })
          .eq("id", app.user_id),
        supabase.from("user_roles").upsert(
          {
            user_id: app.user_id,
            role_id: contribRole?.id ?? null,
            role_name: "contributor",
            assigned_by: auth.ctx.userId,
          },
          { onConflict: "user_id,role_name" }
        ),
        supabase.from("notifications").insert({
          user_id: app.user_id,
          title: "Contributor Access Approved!",
          message:
            "You can now upload Notes, PYQs, and Assignments via the Contributor Studio.",
          type: "approval",
          link_url: "/contributor",
        }),
      ]);
    }

    return NextResponse.json({ application: app });
  }

  if (body.userId) {
    const updates: Record<string, unknown> = {};
    if (body.role && ["student", "contributor", "admin"].includes(body.role)) {
      updates.role = body.role;
      const { data: roleRow } = await supabase
        .from("roles")
        .select("id")
        .eq("name", body.role)
        .single();
      if (roleRow) {
        updates.role_id = roleRow.id;
        await supabase.from("user_roles").upsert(
          {
            user_id: body.userId,
            role_id: roleRow.id,
            role_name: body.role,
            assigned_by: auth.ctx.userId,
          },
          { onConflict: "user_id,role_name" }
        );
      }
    }
    if (typeof body.is_active === "boolean") {
      updates.is_active = body.is_active;
      if (!body.is_active) {
        await supabase.from("user_sessions").delete().eq("user_id", body.userId);
      }
    }

    const { data, error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("id", body.userId)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ user: data });
  }

  return NextResponse.json({ error: "Invalid request" }, { status: 400 });
}
