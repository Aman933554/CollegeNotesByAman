import { NextResponse } from "next/server";
import { registerSchema } from "@/lib/validations";
import { createLocalStudent } from "@/lib/local-db";
import { LOCAL_SESSION_COOKIE, signLocalSession } from "@/lib/local-session";
import { sendWelcomeEmail } from "@/lib/email";

export async function POST(request: Request) {
  const body = await request.json();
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

  await sendWelcomeEmail(profile.email, profile.full_name, profile.referral_code);

  const token = signLocalSession({
    userId: profile.id,
    email: profile.email,
    role: profile.role,
  });

  const response = NextResponse.json({ profile }, { status: 201 });
  response.cookies.set(LOCAL_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });

  return response;
}
