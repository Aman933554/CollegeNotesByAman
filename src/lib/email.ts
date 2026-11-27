import { isResendConfigured } from "@/lib/env";

interface EmailSendResult {
  sent: boolean;
  provider: "resend" | "unconfigured";
  error?: string;
}

async function sendViaResend(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<EmailSendResult> {
  if (!isResendConfigured()) {
    return { sent: false, provider: "unconfigured" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "STUDYVERSE <onboarding@resend.dev>",
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
    });

    if (!res.ok) {
      const msg = await res.text();
      return { sent: false, provider: "resend", error: msg.slice(0, 200) };
    }

    return { sent: true, provider: "resend" };
  } catch (err) {
    return {
      sent: false,
      provider: "resend",
      error: err instanceof Error ? err.message : "Email send failed",
    };
  }
}

export async function sendWelcomeEmail(to: string, fullName: string, referralCode?: string | null) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return sendViaResend({
    to,
    subject: "Welcome to STUDYVERSE — Your B.Tech Learning Ecosystem",
    html: `
      <div style="font-family:Inter,Arial,sans-serif;background:#060a17;color:#f8fafc;padding:32px;border-radius:16px;">
        <h1 style="margin:0;color:#60a5fa;">Welcome to STUDYVERSE, ${fullName}!</h1>
        <p style="color:#cbd5e1;line-height:1.6;">
          Your student profile is ready. Explore unit-wise notes, PYQs, practical files, syllabus breakdowns, and AI Exam Prep Mode.
        </p>
        ${
          referralCode
            ? `<p style="background:#0f172a;padding:12px 16px;border-radius:10px;border:1px solid #1e3a8a;">
                Your unique referral code: <strong style="color:#a78bfa;">${referralCode}</strong><br/>
                Invite classmates via <a href="${appUrl}/register?ref=${referralCode}" style="color:#60a5fa;">${appUrl}/register?ref=${referralCode}</a> to earn 50 StudyVerse Points!
              </p>`
            : ""
        }
        <a href="${appUrl}/dashboard" style="display:inline-block;margin-top:16px;background:#2563eb;color:#ffffff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600;">
          Open Student Dashboard
        </a>
      </div>
    `,
  });
}

export async function sendAnnouncementEmail(to: string, title: string, content: string) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return sendViaResend({
    to,
    subject: `[STUDYVERSE Announcement] ${title}`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;background:#060a17;color:#f8fafc;padding:28px;border-radius:14px;">
        <h2 style="margin-top:0;color:#60a5fa;">${title}</h2>
        <p style="color:#cbd5e1;line-height:1.6;">${content}</p>
        <a href="${appUrl}/notifications" style="display:inline-block;margin-top:14px;color:#60a5fa;">View on STUDYVERSE →</a>
      </div>
    `,
  });
}
