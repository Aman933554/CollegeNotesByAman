import { NextResponse } from "next/server";
import { createClient as createSupabaseClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { isResendConfigured, isSmtpConfigured, isSupabaseConfigured } from "@/lib/env";
import { createLocalStudent, getLocalDb } from "@/lib/local-db";
import { verifyPassword } from "@/lib/local-session";
import { forgotPasswordSchema, loginSchema, registerSchema } from "@/lib/validations";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  createOtpChallenge,
  generateOtpCode,
  OTP_COOKIE_NAME,
  verifyOtpChallenge,
} from "@/lib/otp";
import { sendVerificationOtpEmail } from "@/lib/email";

const resendRequestSchema = z.object({
  purpose: z.enum(["signup", "login"]),
  email: z.string().email("Enter a valid email address"),
  resend: z.literal(true),
  password: z.string().optional(),
  challengeToken: z.string().optional(),
});

async function findSupabaseUserByEmail(
  admin: NonNullable<ReturnType<typeof createAdminClient>>,
  cleanEmail: string
): Promise<User | null> {
  let page = 1;
  while (page <= 10) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 100 });
    if (error || !data?.users?.length) return null;
    const found = data.users.find((u) => (u.email || "").toLowerCase() === cleanEmail);
    if (found) return found;
    if (data.users.length < 100) return null;
    page += 1;
  }
  return null;
}

function createStatelessSupabase() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const purpose =
    body.purpose === "signup"
      ? "signup"
      : body.purpose === "login"
        ? "login"
        : body.purpose === "reset"
          ? "reset"
          : null;
  if (!purpose) {
    return NextResponse.json({ error: "Invalid verification purpose" }, { status: 400 });
  }

  const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const ip = getClientIp(request);
  const rate = checkRateLimit(`otp-send:${ip}:${rawEmail || "anon"}`, 8, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  const origin = new URL(request.url).origin;
  const hasDirectMailProvider = isSmtpConfigured() || isResendConfigured();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();

    if (purpose === "signup") {
      if (body.resend === true) {
        const parsedResend = resendRequestSchema.safeParse(body);
        if (!parsedResend.success) {
          return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
        }
        const row = db
          .prepare("SELECT id, full_name FROM profiles WHERE email = ?")
          .get(rawEmail) as { id: string; full_name: string } | undefined;
        if (!row) {
          return NextResponse.json({ error: "Account not found" }, { status: 404 });
        }

        const code = generateOtpCode();
        const challengeToken = createOtpChallenge({
          email: rawEmail,
          purpose: "signup",
          code,
          userId: row.id,
        });

        const mail = await sendVerificationOtpEmail({
          to: rawEmail,
          fullName: row.full_name,
          otp: code,
          purpose: "signup",
          verifyPageUrl: `${origin}/auth/verify-email?email=${encodeURIComponent(rawEmail)}&purpose=signup`,
        });

        if (hasDirectMailProvider && !mail.sent) {
          return NextResponse.json(
            { error: mail.error || "Could not send verification email" },
            { status: 500 }
          );
        }

        const res = NextResponse.json({
          ok: true,
          delivery: mail.sent ? mail.provider : "local_dev",
          challengeToken,
          ...(mail.sent ? {} : { devCode: code }),
        });
        res.cookies.set(OTP_COOKIE_NAME, challengeToken, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 10 * 60,
        });
        return res;
      }

      const parsed = registerSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid registration details" },
          { status: 400 }
        );
      }

      const { profile, error } = createLocalStudent(parsed.data);
      if (error || !profile) {
        return NextResponse.json({ error: error || "Registration failed" }, { status: 409 });
      }
      db.prepare("UPDATE profiles SET email_verified = 0 WHERE id = ?").run(profile.id);

      const code = generateOtpCode();
      const challengeToken = createOtpChallenge({
        email: rawEmail,
        purpose: "signup",
        code,
        userId: profile.id,
      });

      const mail = await sendVerificationOtpEmail({
        to: rawEmail,
        fullName: parsed.data.fullName,
        otp: code,
        purpose: "signup",
        verifyPageUrl: `${origin}/auth/verify-email?email=${encodeURIComponent(rawEmail)}&purpose=signup`,
      });

      if (hasDirectMailProvider && !mail.sent) {
        return NextResponse.json(
          { error: mail.error || "Failed to send verification email" },
          { status: 500 }
        );
      }

      const res = NextResponse.json({
        ok: true,
        delivery: mail.sent ? mail.provider : "local_dev",
        challengeToken,
        ...(mail.sent ? {} : { devCode: code }),
      });
      res.cookies.set(OTP_COOKIE_NAME, challengeToken, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 10 * 60,
      });
      return res;
    }

    if (purpose === "reset") {
      const parsedReset = forgotPasswordSchema.safeParse({ email: rawEmail });
      if (!parsedReset.success) {
        return NextResponse.json(
          { error: parsedReset.error.issues[0]?.message || "Enter a valid email address" },
          { status: 400 }
        );
      }
      const row = db
        .prepare("SELECT id, full_name, is_active FROM profiles WHERE email = ?")
        .get(rawEmail) as { id: string; full_name: string; is_active: number } | undefined;
      if (!row) {
        return NextResponse.json(
          { error: "No account found with this email address." },
          { status: 404 }
        );
      }
      if (!row.is_active) {
        return NextResponse.json(
          { error: "Your account is suspended. Contact an administrator." },
          { status: 403 }
        );
      }

      const code = generateOtpCode();
      const challengeToken = createOtpChallenge({
        email: rawEmail,
        purpose: "reset",
        code,
        userId: row.id,
      });
      const mail = await sendVerificationOtpEmail({
        to: rawEmail,
        fullName: row.full_name,
        otp: code,
        purpose: "reset",
      });
      if (hasDirectMailProvider && !mail.sent) {
        return NextResponse.json(
          { error: mail.error || "Failed to send password reset code" },
          { status: 500 }
        );
      }
      const res = NextResponse.json({
        ok: true,
        delivery: mail.sent ? mail.provider : "local_dev",
        challengeToken,
        ...(mail.sent ? {} : { devCode: code }),
      });
      res.cookies.set(OTP_COOKIE_NAME, challengeToken, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 10 * 60,
      });
      return res;
    }

    // Local SQLite Login
    const row = db
      .prepare("SELECT id, full_name, password_hash, is_active FROM profiles WHERE email = ?")
      .get(rawEmail) as
      | { id: string; full_name: string; password_hash: string; is_active: number }
      | undefined;

    if (body.resend === true) {
      const cookieStore = await cookies();
      const existingToken =
        (typeof body.challengeToken === "string" && body.challengeToken) ||
        cookieStore.get(OTP_COOKIE_NAME)?.value;
      const password = typeof body.password === "string" ? body.password : "";
      const hasValidPw = Boolean(row && password && verifyPassword(password, row.password_hash));
      const checkPrior = verifyOtpChallenge(existingToken, {
        email: rawEmail,
        purpose: "login",
        code: "000000",
      });
      // Allow resend if password matches OR a valid-signature prior challenge exists
      if (!row || (!hasValidPw && !checkPrior.reason?.includes("Incorrect verification code"))) {
        return NextResponse.json({ error: "Please enter your password again to resend OTP." }, { status: 401 });
      }
    } else {
      const parsedLogin = loginSchema.safeParse(body);
      if (!parsedLogin.success) {
        return NextResponse.json(
          { error: parsedLogin.error.issues[0]?.message || "Invalid email or password" },
          { status: 400 }
        );
      }
      if (!row || !verifyPassword(parsedLogin.data.password, row.password_hash)) {
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
      }
      if (!row.is_active) {
        return NextResponse.json(
          { error: "Your account has been suspended. Contact an administrator." },
          { status: 403 }
        );
      }
    }

    const code = generateOtpCode();
    const challengeToken = createOtpChallenge({
      email: rawEmail,
      purpose: "login",
      code,
      userId: row.id,
    });
    const mail = await sendVerificationOtpEmail({
      to: rawEmail,
      fullName: row.full_name,
      otp: code,
      purpose: "login",
    });

    if (hasDirectMailProvider && !mail.sent) {
      return NextResponse.json(
        { error: mail.error || "Failed to send login verification code" },
        { status: 500 }
      );
    }

    const res = NextResponse.json({
      ok: true,
      requiresOtp: true,
      delivery: mail.sent ? mail.provider : "local_dev",
      challengeToken,
      ...(mail.sent ? {} : { devCode: code }),
    });
    res.cookies.set(OTP_COOKIE_NAME, challengeToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 10 * 60,
    });
    return res;
  }

  // Cloud Supabase Mode
  const admin = createAdminClient();
  const stateless = createStatelessSupabase();

  if (purpose === "signup") {
    if (body.resend === true) {
      const parsedResend = resendRequestSchema.safeParse(body);
      if (!parsedResend.success) {
        return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
      }

      if (admin) {
        const existingUser = await findSupabaseUserByEmail(admin, rawEmail);
        if (!existingUser) {
          return NextResponse.json(
            { error: "No pending registration found for this email. Please register first." },
            { status: 404 }
          );
        }
        if (existingUser.email_confirmed_at) {
          return NextResponse.json(
            { error: "This email is already verified. Please proceed to login." },
            { status: 400 }
          );
        }

        if (hasDirectMailProvider) {
          const code = generateOtpCode();
          const challengeToken = createOtpChallenge({
            email: rawEmail,
            purpose: "signup",
            code,
            userId: existingUser.id,
          });
          const mail = await sendVerificationOtpEmail({
            to: rawEmail,
            fullName: String(existingUser.user_metadata?.full_name || "Student"),
            otp: code,
            purpose: "signup",
            verifyPageUrl: `${origin}/auth/verify-email?email=${encodeURIComponent(rawEmail)}&purpose=signup`,
          });
          if (mail.sent) {
            const res = NextResponse.json({
              ok: true,
              delivery: mail.provider,
              challengeToken,
              message: `Verification code resent to ${rawEmail}.`,
            });
            res.cookies.set(OTP_COOKIE_NAME, challengeToken, {
              httpOnly: true,
              sameSite: "lax",
              path: "/",
              maxAge: 10 * 60,
            });
            return res;
          }

          return NextResponse.json(
            { error: mail.error || "Could not send verification email via SMTP." },
            { status: 500 }
          );
        }
      }

      const { error: resendErr } = await stateless.auth.resend({
        type: "signup",
        email: rawEmail,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
        },
      });
      if (resendErr) {
        return NextResponse.json({ error: resendErr.message }, { status: 500 });
      }
      return NextResponse.json({
        ok: true,
        delivery: "supabase",
        message: `Verification email resent to ${rawEmail}.`,
      });
    }

    // Initial Registration
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Check registration fields" },
        { status: 400 }
      );
    }

    const userMetadata = {
      full_name: parsed.data.fullName.trim(),
      college_name: parsed.data.collegeName.trim(),
      university: parsed.data.university.trim(),
      state: parsed.data.state.trim(),
      branch_id: parsed.data.branchId,
      academic_year_id: parsed.data.academicYearId,
      semester_id: parsed.data.semesterId,
      referred_by_code: (parsed.data.referralCode || "").trim().toUpperCase(),
      terms_accepted: "true",
    };

    if (admin) {
      const existingUser = await findSupabaseUserByEmail(admin, rawEmail);
      if (existingUser && existingUser.email_confirmed_at) {
        return NextResponse.json(
          { error: "An account with this email already exists. Please sign in or reset your password." },
          { status: 409 }
        );
      }

      let userId: string;
      if (existingUser) {
        const { data: updated, error: updateErr } = await admin.auth.admin.updateUserById(
          existingUser.id,
          {
            password: parsed.data.password,
            email_confirm: false,
            user_metadata: userMetadata,
          }
        );
        if (updateErr || !updated.user) {
          return NextResponse.json(
            { error: updateErr?.message || "Failed to refresh pending registration" },
            { status: 500 }
          );
        }
        userId = updated.user.id;
      } else {
        const { data: created, error: createErr } = await admin.auth.admin.createUser({
          email: rawEmail,
          password: parsed.data.password,
          email_confirm: false,
          user_metadata: userMetadata,
        });
        if (createErr || !created.user) {
          return NextResponse.json(
            { error: createErr?.message || "Failed to create student account" },
            { status: 400 }
          );
        }
        userId = created.user.id;
      }

      if (hasDirectMailProvider) {
        const code = generateOtpCode();
        const challengeToken = createOtpChallenge({
          email: rawEmail,
          purpose: "signup",
          code,
          userId,
        });
        const mail = await sendVerificationOtpEmail({
          to: rawEmail,
          fullName: parsed.data.fullName,
          otp: code,
          purpose: "signup",
          verifyPageUrl: `${origin}/auth/verify-email?email=${encodeURIComponent(rawEmail)}&purpose=signup`,
        });

        if (mail.sent) {
          const res = NextResponse.json({
            ok: true,
            delivery: mail.provider,
            challengeToken,
            message: `6-digit verification code sent to ${rawEmail}.`,
          });
          res.cookies.set(OTP_COOKIE_NAME, challengeToken, {
            httpOnly: true,
            sameSite: "lax",
            path: "/",
            maxAge: 10 * 60,
          });
          return res;
        }

        return NextResponse.json(
          { error: mail.error || "Failed to deliver verification email via SMTP." },
          { status: 500 }
        );
      }

      // Fallback to Supabase Auth email if direct SMTP/Resend isn't configured or failed
      const { error: resendErr } = await stateless.auth.resend({
        type: "signup",
        email: rawEmail,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
        },
      });
      if (resendErr) {
        return NextResponse.json({ error: resendErr.message }, { status: 500 });
      }
      return NextResponse.json({
        ok: true,
        delivery: "supabase",
        message: `Verification email sent to ${rawEmail}.`,
      });
    }

    // Standard anon signUp fallback if no service key
    const { data, error } = await stateless.auth.signUp({
      email: rawEmail,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
        data: userMetadata,
      },
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 }
      );
    }
    return NextResponse.json({
      ok: true,
      delivery: "supabase",
      message: `Verification email sent to ${rawEmail}.`,
    });
  }

  if (purpose === "reset") {
    const parsedReset = forgotPasswordSchema.safeParse({ email: rawEmail });
    if (!parsedReset.success) {
      return NextResponse.json(
        { error: parsedReset.error.issues[0]?.message || "Enter a valid email address" },
        { status: 400 }
      );
    }

    if (admin) {
      const existingUser = await findSupabaseUserByEmail(admin, rawEmail);
      if (!existingUser) {
        return NextResponse.json(
          { error: "No STUDYVERSE account found with this email address. Check spelling or create an account." },
          { status: 404 }
        );
      }

      if (hasDirectMailProvider) {
        const code = generateOtpCode();
        const challengeToken = createOtpChallenge({
          email: rawEmail,
          purpose: "reset",
          code,
          userId: existingUser.id,
        });
        const mail = await sendVerificationOtpEmail({
          to: rawEmail,
          fullName: String(existingUser.user_metadata?.full_name || "Student"),
          otp: code,
          purpose: "reset",
        });

        if (!mail.sent) {
          return NextResponse.json(
            { error: mail.error || "Failed to send password reset code via SMTP." },
            { status: 500 }
          );
        }

        const res = NextResponse.json({
          ok: true,
          delivery: mail.provider,
          challengeToken,
          message: `6-digit password reset code sent to ${rawEmail}.`,
        });
        res.cookies.set(OTP_COOKIE_NAME, challengeToken, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 10 * 60,
        });
        return res;
      }
    }

    const { error: resetErr } = await stateless.auth.resetPasswordForEmail(rawEmail, {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    });
    if (resetErr) {
      return NextResponse.json({ error: resetErr.message }, { status: 500 });
    }
    return NextResponse.json({
      ok: true,
      delivery: "supabase",
      message: `Password reset link sent to ${rawEmail}.`,
    });
  }

  // Cloud Supabase Login Step 1 -> Verify Email & Password, then send Login OTP
  let verifiedUserId: string | undefined;
  let fullName = "Student";

  if (body.resend === true) {
    const cookieStore = await cookies();
    const existingToken =
      (typeof body.challengeToken === "string" && body.challengeToken) ||
      cookieStore.get(OTP_COOKIE_NAME)?.value;
    const password = typeof body.password === "string" ? body.password : "";

    if (password) {
      const { data: authData, error: authErr } = await stateless.auth.signInWithPassword({
        email: rawEmail,
        password,
      });
      if (authErr || !authData.user) {
        return NextResponse.json(
          { error: authErr?.message || "Invalid email or password." },
          { status: 401 }
        );
      }
      verifiedUserId = authData.user.id;
      fullName = String(authData.user.user_metadata?.full_name || "Student");
    } else {
      const prior = verifyOtpChallenge(existingToken, {
        email: rawEmail,
        purpose: "login",
        code: "000000",
      });
      if (!prior.reason?.includes("Incorrect verification code")) {
        return NextResponse.json(
          { error: "Login verification session expired. Please enter your password again." },
          { status: 401 }
        );
      }
      if (admin) {
        const user = await findSupabaseUserByEmail(admin, rawEmail);
        verifiedUserId = user?.id;
        fullName = String(user?.user_metadata?.full_name || "Student");
      }
    }
  } else {
    const parsedLogin = loginSchema.safeParse(body);
    if (!parsedLogin.success) {
      return NextResponse.json(
        { error: parsedLogin.error.issues[0]?.message || "Invalid email or password" },
        { status: 400 }
      );
    }

    const { data: authData, error: authErr } = await stateless.auth.signInWithPassword({
      email: rawEmail,
      password: parsedLogin.data.password,
    });

    if (authErr) {
      if (authErr.message.toLowerCase().includes("email not confirmed")) {
        return NextResponse.json(
          {
            error: "Your email is not verified yet. Please verify your email code before signing in.",
            needsEmailVerification: true,
          },
          { status: 403 }
        );
      }
      return NextResponse.json({ error: authErr.message }, { status: 401 });
    }

    if (!authData.user) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (!authData.user.email_confirmed_at) {
      return NextResponse.json(
        {
          error: "Please verify your email address before signing in.",
          needsEmailVerification: true,
        },
        { status: 403 }
      );
    }

    verifiedUserId = authData.user.id;
    fullName = String(authData.user.user_metadata?.full_name || "Student");
  }

  if (hasDirectMailProvider) {
    const code = generateOtpCode();
    const challengeToken = createOtpChallenge({
      email: rawEmail,
      purpose: "login",
      code,
      userId: verifiedUserId,
    });

    const mail = await sendVerificationOtpEmail({
      to: rawEmail,
      fullName,
      otp: code,
      purpose: "login",
    });

    if (mail.sent) {
      const res = NextResponse.json({
        ok: true,
        requiresOtp: true,
        delivery: mail.provider,
        challengeToken,
        message: `6-digit verification code sent to ${rawEmail}.`,
      });
      res.cookies.set(OTP_COOKIE_NAME, challengeToken, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 10 * 60,
      });
      return res;
    }

    return NextResponse.json(
      { error: mail.error || "Could not send login verification email." },
      { status: 500 }
    );
  }

  // Fallback to Supabase Email OTP if server SMTP/Resend isn't configured (e.g. missing Vercel env var)
  const { error: otpErr } = await stateless.auth.signInWithOtp({
    email: rawEmail,
    options: { shouldCreateUser: false },
  });
  if (otpErr) {
    return NextResponse.json({ error: otpErr.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    requiresOtp: true,
    delivery: "supabase",
    message: `Verification code sent to ${rawEmail}.`,
  });
}
