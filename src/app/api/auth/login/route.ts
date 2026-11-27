import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/validations";
import { getLocalDb, hydrateLocalProfile, logLocalActivity } from "@/lib/local-db";
import {
  LOCAL_SESSION_COOKIE,
  signLocalSession,
  verifyPassword,
} from "@/lib/local-session";

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid email or password" },
      { status: 400 }
    );
  }

  const db = getLocalDb();
  const cleanEmail = parsed.data.email.trim().toLowerCase();
  const row = db
    .prepare("SELECT * FROM profiles WHERE email = ?")
    .get(cleanEmail) as Record<string, unknown> | undefined;

  if (!row || !verifyPassword(parsed.data.password, String(row.password_hash || ""))) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  if (!row.is_active) {
    return NextResponse.json(
      { error: "Your account has been suspended. Contact an administrator." },
      { status: 403 }
    );
  }

  const now = new Date().toISOString();
  db.prepare("UPDATE profiles SET last_login_at = ?, last_active_at = ? WHERE id = ?").run(
    now,
    now,
    String(row.id)
  );
  db.prepare(
    `INSERT INTO user_sessions (user_id, last_seen_at, current_page, updated_at)
     VALUES (?, ?, '/dashboard', ?)
     ON CONFLICT (user_id) DO UPDATE SET last_seen_at = excluded.last_seen_at, updated_at = excluded.updated_at`
  ).run(String(row.id), now, now);
  logLocalActivity(db, String(row.id), "login", "Signed in via email", 0);

  const refreshed = db
    .prepare("SELECT * FROM profiles WHERE id = ?")
    .get(String(row.id)) as Record<string, unknown>;
  const profile = hydrateLocalProfile(refreshed)!;
  const token = signLocalSession({
    userId: profile.id,
    email: profile.email,
    role: profile.role,
  });

  const response = NextResponse.json({ profile });
  response.cookies.set(LOCAL_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });

  return response;
}
