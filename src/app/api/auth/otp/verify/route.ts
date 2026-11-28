import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb, hydrateLocalProfile, logLocalActivity } from "@/lib/local-db";
import { hashPassword, LOCAL_SESSION_COOKIE, signLocalSession } from "@/lib/local-session";
import { resetPasswordSchema } from "@/lib/validations";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { OTP_COOKIE_NAME, verifyOtpChallenge } from "@/lib/otp";
import { sendWelcomeEmail } from "@/lib/email";

const verifySchema = z.object({
  purpose: z.enum(["signup", "login", "reset"]),
  email: z.string().email("Enter a valid email address"),
  code: z
    .string()
    .trim()
    .regex(/^\d{6,8}$/, "Enter the 6-digit verification code from your email"),
  password: z.string().optional(),
  confirmPassword: z.string().optional(),
  challengeToken: z.string().optional(),
  delivery: z.string().optional(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid verification code" },
      { status: 400 }
    );
  }

  const cleanEmail = parsed.data.email.trim().toLowerCase();
  const ip = getClientIp(request);
  const rate = checkRateLimit(`otp-verify:${ip}:${cleanEmail}`, 12, 5 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many incorrect attempts. Please request a fresh verification code." },
      { status: 429 }
    );
  }

  const cookieStore = await cookies();
  const token = parsed.data.challengeToken || cookieStore.get(OTP_COOKIE_NAME)?.value;

  // Local SQLite mode
  if (!isSupabaseConfigured()) {
    const check = verifyOtpChallenge(token, {
      email: cleanEmail,
      purpose: parsed.data.purpose,
      code: parsed.data.code,
    });
    if (!check.valid) {
      return NextResponse.json({ error: check.reason || "Invalid code" }, { status: 400 });
    }

    const db = getLocalDb();
    const row = db
      .prepare("SELECT * FROM profiles WHERE email = ?")
      .get(cleanEmail) as Record<string, unknown> | undefined;
    if (!row) {
      return NextResponse.json({ error: "Student profile not found." }, { status: 404 });
    }

    const now = new Date().toISOString();
    if (parsed.data.purpose === "reset") {
      const pwCheck = resetPasswordSchema.safeParse({
        password: parsed.data.password || "",
        confirmPassword: parsed.data.confirmPassword ?? parsed.data.password ?? "",
      });
      if (!pwCheck.success) {
        return NextResponse.json(
          { error: pwCheck.error.issues[0]?.message || "Enter a valid new password" },
          { status: 400 }
        );
      }
      db.prepare(
        "UPDATE profiles SET password_hash = ?, email_verified = 1, last_login_at = ?, last_active_at = ?, updated_at = ? WHERE id = ?"
      ).run(hashPassword(pwCheck.data.password), now, now, now, String(row.id));
      logLocalActivity(db, String(row.id), "password_reset", "Reset account password via email OTP", 0);
    } else {
      db.prepare(
        "UPDATE profiles SET email_verified = 1, last_login_at = ?, last_active_at = ?, updated_at = ? WHERE id = ?"
      ).run(now, now, now, String(row.id));

      if (parsed.data.purpose === "signup") {
        await sendWelcomeEmail(
          cleanEmail,
          String(row.full_name || "Student"),
          row.referral_code ? String(row.referral_code) : null
        );
      }
    }

    db.prepare(
      `INSERT INTO user_sessions (user_id, last_seen_at, current_page, updated_at)
       VALUES (?, ?, '/dashboard', ?)
       ON CONFLICT (user_id) DO UPDATE SET last_seen_at = excluded.last_seen_at, updated_at = excluded.updated_at`
    ).run(String(row.id), now, now);
    if (parsed.data.purpose !== "reset") {
      logLocalActivity(db, String(row.id), "login", "Verified email OTP sign-in", 0);
    }

    const profile = hydrateLocalProfile(row)!;
    const sessionToken = signLocalSession({
      userId: profile.id,
      email: profile.email,
      role: profile.role,
    });

    const redirectTo = profile.onboarding_completed === false ? "/onboarding" : "/dashboard";
    const res = NextResponse.json({
      ok: true,
      signedIn: true,
      profile,
      redirectTo,
    });
    res.cookies.set(LOCAL_SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    res.cookies.set(OTP_COOKIE_NAME, "", { path: "/", maxAge: 0 });
    return res;
  }

  // Cloud Supabase Mode
  const supabase = await createClient();
  const admin = createAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: "Authentication service unavailable" }, { status: 500 });
  }

  let verifiedUserId: string | undefined;

  if (token) {
    const check = verifyOtpChallenge(token, {
      email: cleanEmail,
      purpose: parsed.data.purpose,
      code: parsed.data.code,
    });
    if (!check.valid) {
      return NextResponse.json({ error: check.reason || "Incorrect verification code" }, { status: 400 });
    }
    verifiedUserId = check.userId;
  } else {
    // Fallback when Supabase built-in Email OTP was used
    const { data: otpData, error: otpErr } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: parsed.data.code,
      type: parsed.data.purpose === "signup" ? "signup" : "email",
    });
    if (otpErr || !otpData.user) {
      return NextResponse.json(
        { error: otpErr?.message || "Invalid or expired verification code." },
        { status: 400 }
      );
    }
    verifiedUserId = otpData.user.id;
  }

  // Resolve user ID if missing
  if (!verifiedUserId && admin) {
    const { data: listData } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
    verifiedUserId = listData?.users.find(
      (u) => (u.email || "").toLowerCase() === cleanEmail
    )?.id;
  }

  if (parsed.data.purpose === "reset") {
    const pwCheck = resetPasswordSchema.safeParse({
      password: parsed.data.password || "",
      confirmPassword: parsed.data.confirmPassword ?? parsed.data.password ?? "",
    });
    if (!pwCheck.success) {
      return NextResponse.json(
        { error: pwCheck.error.issues[0]?.message || "Enter a valid new password" },
        { status: 400 }
      );
    }
    if (!admin || !verifiedUserId) {
      return NextResponse.json(
        { error: "Password reset service requires admin privileges." },
        { status: 500 }
      );
    }
    const { error: pwErr } = await admin.auth.admin.updateUserById(verifiedUserId, {
      password: pwCheck.data.password,
      email_confirm: true,
    });
    if (pwErr) {
      return NextResponse.json({ error: pwErr.message }, { status: 400 });
    }
  } else if (admin && verifiedUserId) {
    await admin.auth.admin.updateUserById(verifiedUserId, { email_confirm: true });
  }

  // If password is supplied, issue real SSR auth cookies now that OTP is verified
  let signedIn = false;
  if (parsed.data.password) {
    const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: parsed.data.password,
    });
    if (signInErr || !signInData.user) {
      return NextResponse.json(
        { error: signInErr?.message || "Failed to establish verified session" },
        { status: 401 }
      );
    }
    verifiedUserId = signInData.user.id;
    signedIn = true;
  } else {
    const { data: currentAuth } = await supabase.auth.getUser();
    signedIn = Boolean(currentAuth.user);
    if (currentAuth.user) {
      verifiedUserId = currentAuth.user.id;
    }
  }

  let redirectTo = parsed.data.purpose === "signup" ? "/onboarding" : "/dashboard";
  if (verifiedUserId) {
    const dbClient = admin ?? supabase;
    const now = new Date().toISOString();
    const { data: prof } = await dbClient
      .from("profiles")
      .select("full_name, referral_code, onboarding_completed")
      .eq("id", verifiedUserId)
      .maybeSingle();

    await Promise.all([
      dbClient
        .from("profiles")
        .update({
          email_verified: true,
          auth_provider: "email",
          last_login_at: now,
          last_active_at: now,
        })
        .eq("id", verifiedUserId),
      dbClient.from("user_sessions").upsert({
        user_id: verifiedUserId,
        last_seen_at: now,
        current_page: redirectTo,
        updated_at: now,
      }),
      dbClient.from("user_activity").insert({
        user_id: verifiedUserId,
        activity_type:
          parsed.data.purpose === "signup"
            ? "signup"
            : parsed.data.purpose === "reset"
              ? "password_reset"
              : "login",
        title:
          parsed.data.purpose === "signup"
            ? "Verified email & activated account"
            : parsed.data.purpose === "reset"
              ? "Reset password with email OTP verification"
              : "Signed in with email OTP verification",
        points_earned: 0,
      }),
    ]);

    if (prof && prof.onboarding_completed === false) {
      redirectTo = "/onboarding";
    } else if (!signedIn) {
      redirectTo = "/login?verified=1";
    }

    if (parsed.data.purpose === "signup") {
      await sendWelcomeEmail(
        cleanEmail,
        String(prof?.full_name || "Student"),
        prof?.referral_code ? String(prof.referral_code) : null
      ).catch(() => {});
    }
  } else if (!signedIn) {
    redirectTo = "/login?verified=1";
  }

  const res = NextResponse.json({
    ok: true,
    signedIn,
    redirectTo,
  });
  res.cookies.set(OTP_COOKIE_NAME, "", { path: "/", maxAge: 0 });
  return res;
}
