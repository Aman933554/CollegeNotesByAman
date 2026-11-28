import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const OTP_COOKIE_NAME = "sv_otp_challenge";
export type OtpPurpose = "signup" | "login" | "reset";

interface OtpPayload {
  email: string;
  purpose: OtpPurpose;
  otpHash: string;
  userId?: string;
  exp: number;
}

function getOtpSecret(): string {
  return (
    process.env.LOCAL_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    `studyverse-otp-secret-${process.cwd()}`
  );
}

function hashOtpCode(email: string, purpose: OtpPurpose, code: string): string {
  return createHmac("sha256", getOtpSecret())
    .update(`${email.trim().toLowerCase()}|${purpose}|${code.trim()}`)
    .digest("hex");
}

export function generateOtpCode(): string {
  return String(randomInt(100000, 1000000));
}

export function createOtpChallenge(params: {
  email: string;
  purpose: OtpPurpose;
  code: string;
  userId?: string;
  ttlMs?: number;
}): string {
  const email = params.email.trim().toLowerCase();
  const payload: OtpPayload = {
    email,
    purpose: params.purpose,
    otpHash: hashOtpCode(email, params.purpose, params.code),
    userId: params.userId,
    exp: Date.now() + (params.ttlMs ?? 10 * 60 * 1000),
  };

  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", getOtpSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyOtpChallenge(
  token: string | undefined | null,
  expected: { email: string; purpose: OtpPurpose; code: string }
): { valid: boolean; userId?: string; reason?: string } {
  if (!token) {
    return { valid: false, reason: "Verification session expired. Request a new code." };
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return { valid: false, reason: "Invalid verification token." };
  }

  const [encoded, sig] = parts;
  const expectedSig = createHmac("sha256", getOtpSecret()).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);

  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, reason: "Invalid verification signature." };
  }

  let payload: OtpPayload;
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as OtpPayload;
  } catch {
    return { valid: false, reason: "Corrupted verification token." };
  }

  if (!payload.exp || payload.exp < Date.now()) {
    return { valid: false, reason: "Verification code expired. Please request a fresh code." };
  }

  const cleanEmail = expected.email.trim().toLowerCase();
  if (payload.email !== cleanEmail || payload.purpose !== expected.purpose) {
    return { valid: false, reason: "Verification code does not match this email or action." };
  }

  const expectedHash = hashOtpCode(cleanEmail, expected.purpose, expected.code);
  const actualBuf = Buffer.from(payload.otpHash);
  const targetBuf = Buffer.from(expectedHash);

  if (actualBuf.length !== targetBuf.length || !timingSafeEqual(actualBuf, targetBuf)) {
    return { valid: false, reason: "Incorrect verification code. Please check your email and try again." };
  }

  return { valid: true, userId: payload.userId };
}
