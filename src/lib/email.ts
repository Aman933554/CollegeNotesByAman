import net from "node:net";
import tls from "node:tls";
import { randomUUID } from "node:crypto";
import { isResendConfigured, isSmtpConfigured } from "@/lib/env";

export interface EmailSendResult {
  sent: boolean;
  provider: "smtp" | "resend" | "unconfigured";
  error?: string;
}

function wrapBase64(input: string): string {
  const b64 = Buffer.from(input, "utf8").toString("base64");
  return b64.match(/.{1,76}/g)?.join("\r\n") ?? b64;
}

function encodeMimeHeader(value: string): string {
  return /[^\x20-\x7E]/.test(value)
    ? `=?UTF-8?B?${Buffer.from(value, "utf8").toString("base64")}?=`
    : value;
}

function extractAddress(fromHeader: string): string {
  const match = fromHeader.match(/<([^>]+)>/);
  return (match?.[1] || fromHeader).trim();
}

async function sendViaSmtp(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<EmailSendResult> {
  if (!isSmtpConfigured()) {
    return { sent: false, provider: "unconfigured" };
  }

  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER!.trim();
  const pass = process.env.SMTP_PASS!.trim();
  const fromHeader = process.env.SMTP_FROM?.trim() || `STUDYVERSE <${user}>`;
  const envelopeFrom = extractAddress(fromHeader);
  const envelopeDomain = envelopeFrom.split("@")[1] || "gmail.com";
  const toAddress = extractAddress(params.to);
  const boundary = `sv-${randomUUID()}`;
  const plainText =
    params.text ||
    params.html
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const mimeBody = [
    `From: ${fromHeader}`,
    `To: <${toAddress}>`,
    `Subject: ${encodeMimeHeader(params.subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${randomUUID()}@${envelopeDomain}>`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    wrapBase64(plainText),
    "",
    `--${boundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    wrapBase64(params.html),
    "",
    `--${boundary}--`,
    ".",
    "",
  ].join("\r\n");

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: EmailSendResult) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const useDirectTls = port === 465;
    let socket: net.Socket | tls.TLSSocket = useDirectTls
      ? tls.connect({ host, port, servername: host })
      : net.connect({ host, port });

    let step:
      | "greeting"
      | "ehlo"
      | "starttls"
      | "ehlo_tls"
      | "auth"
      | "auth_user"
      | "auth_pass"
      | "mail_from"
      | "rcpt_to"
      | "data"
      | "body" = "greeting";
    let buffer = "";

    const fail = (message: string) => {
      try {
        socket.destroy();
      } catch {
        // ignore
      }
      finish({ sent: false, provider: "smtp", error: message });
    };

    const handleLineBlock = (block: string) => {
      const lines = block
        .split(/\r?\n/)
        .map((l) => l.trimEnd())
        .filter(Boolean);
      const lastLine = lines[lines.length - 1];
      if (!lastLine || /^\d{3}-/.test(lastLine)) {
        return; // Wait for final SMTP status line (`XXX ...`)
      }
      buffer = "";

      const code = Number(lastLine.slice(0, 3));
      if (code >= 400) {
        fail(`SMTP ${lastLine}`);
        return;
      }

      if (step === "greeting" && code === 220) {
        step = "ehlo";
        socket.write("EHLO studyverse.app\r\n");
      } else if (step === "ehlo" && code === 250) {
        if (!useDirectTls) {
          step = "starttls";
          socket.write("STARTTLS\r\n");
        } else {
          step = "auth";
          socket.write("AUTH LOGIN\r\n");
        }
      } else if (step === "starttls" && code === 220) {
        step = "ehlo_tls";
        socket.removeAllListeners("data");
        const tlsSocket = tls.connect({ socket, servername: host }, () => {
          tlsSocket.write("EHLO studyverse.app\r\n");
        });
        tlsSocket.setTimeout(12_000);
        tlsSocket.on("timeout", () => fail("SMTP TLS timed out"));
        tlsSocket.on("error", (err) => fail(err.message));
        tlsSocket.on("data", onData);
        socket = tlsSocket;
      } else if (step === "ehlo_tls" && code === 250) {
        step = "auth";
        socket.write("AUTH LOGIN\r\n");
      } else if (step === "auth" && code === 334) {
        step = "auth_user";
        socket.write(`${Buffer.from(user, "utf8").toString("base64")}\r\n`);
      } else if (step === "auth_user" && code === 334) {
        step = "auth_pass";
        socket.write(`${Buffer.from(pass, "utf8").toString("base64")}\r\n`);
      } else if (step === "auth_pass" && code === 235) {
        step = "mail_from";
        socket.write(`MAIL FROM:<${envelopeFrom}>\r\n`);
      } else if (step === "mail_from" && code === 250) {
        step = "rcpt_to";
        socket.write(`RCPT TO:<${toAddress}>\r\n`);
      } else if (step === "rcpt_to" && code === 250) {
        step = "data";
        socket.write("DATA\r\n");
      } else if (step === "data" && code === 354) {
        step = "body";
        socket.write(mimeBody);
      } else if (step === "body" && code === 250) {
        socket.end("QUIT\r\n");
        finish({ sent: true, provider: "smtp" });
      }
    };

    const onData = (chunk: Buffer) => {
      buffer += chunk.toString("utf8");
      if (!buffer.endsWith("\n")) return;
      handleLineBlock(buffer);
    };

    socket.setTimeout(12_000);
    socket.on("timeout", () => fail("SMTP connection timed out"));
    socket.on("error", (err) => fail(err.message));
    socket.on("data", onData);
  });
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

async function deliverEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<EmailSendResult> {
  if (isSmtpConfigured()) {
    const smtpRes = await sendViaSmtp(params);
    if (smtpRes.sent) return smtpRes;
    if (isResendConfigured()) {
      return sendViaResend(params);
    }
    return smtpRes;
  }

  return sendViaResend(params);
}

export async function sendVerificationOtpEmail(params: {
  to: string;
  fullName?: string;
  otp: string;
  purpose: "signup" | "login" | "reset";
  verifyPageUrl?: string;
}): Promise<EmailSendResult> {
  const isSignup = params.purpose === "signup";
  const isReset = params.purpose === "reset";
  const greetingName = params.fullName?.trim() || "Student";
  const includePublicLink = Boolean(
    params.verifyPageUrl && !params.verifyPageUrl.includes("localhost") && !params.verifyPageUrl.includes("127.0.0.1")
  );
  const subject = isSignup
    ? `${params.otp} - STUDYVERSE Account Verification Code`
    : isReset
      ? `${params.otp} - STUDYVERSE Password Reset Code`
      : `${params.otp} - STUDYVERSE Login Verification Code`;

  const actionCopy = isSignup
    ? "Enter this 6-digit One-Time Verification Code on STUDYVERSE to verify your email and complete your registration:"
    : isReset
      ? "Enter this 6-digit One-Time Verification Code on STUDYVERSE to reset your password:"
      : "Enter this 6-digit One-Time Verification Code on STUDYVERSE to complete your login:";

  const plainText = [
    `Hi ${greetingName},`,
    "",
    isSignup
      ? `Your STUDYVERSE account verification code (OTP) is: ${params.otp}`
      : isReset
        ? `Your STUDYVERSE password reset code (OTP) is: ${params.otp}`
        : `Your STUDYVERSE login verification code (OTP) is: ${params.otp}`,
    "",
    "This code expires in 10 minutes. Enter it on the STUDYVERSE verification page.",
    includePublicLink && params.verifyPageUrl ? `Verify here: ${params.verifyPageUrl}` : "",
    "",
    "If you did not request this code, please ignore this email.",
  ]
    .filter(Boolean)
    .join("\n");

  return deliverEmail({
    to: params.to,
    subject,
    text: plainText,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;background:#ffffff;color:#0f172a;padding:28px;border:1px solid #e2e8f0;border-radius:14px;max-width:520px;margin:0 auto;">
        <div style="font-size:12px;font-weight:700;letter-spacing:1.4px;color:#2563eb;text-transform:uppercase;margin-bottom:8px;">
          STUDYVERSE Verification
        </div>
        <h2 style="margin:0 0 12px;font-size:20px;color:#0f172a;">
          ${
            isSignup
              ? "Verify Your Email to Activate Account"
              : isReset
                ? "Reset Your STUDYVERSE Password"
                : "Confirm Your Sign-In"
          }
        </h2>
        <p style="margin:0 0 18px;color:#334155;font-size:14px;line-height:1.6;">
          Hi ${greetingName},<br/>
          ${actionCopy}
        </p>
        <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:16px 24px;text-align:center;margin:18px 0;">
          <div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#64748b;margin-bottom:6px;">
            Verification Code (Valid 10 mins)
          </div>
          <div style="font-family:Consolas,Monaco,monospace;font-size:32px;font-weight:800;letter-spacing:8px;color:#1d4ed8;">
            ${params.otp}
          </div>
        </div>
        ${
          includePublicLink && params.verifyPageUrl
            ? `<div style="text-align:center;margin:18px 0;">
                <a href="${params.verifyPageUrl}" style="display:inline-block;background:#2563eb;color:#ffffff;padding:11px 20px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;">
                  Enter Code on STUDYVERSE
                </a>
              </div>`
            : ""
        }
        <p style="margin:18px 0 0;color:#64748b;font-size:12px;line-height:1.5;">
          If you did not request this verification, you can safely ignore this message. Never share this code with anyone.
        </p>
      </div>
    `,
  });
}

export async function sendWelcomeEmail(to: string, fullName: string, referralCode?: string | null) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return deliverEmail({
    to,
    subject: "Welcome to STUDYVERSE — Your B.Tech Learning Ecosystem",
    html: `
      <div style="font-family:Inter,Arial,sans-serif;background:#060a17;color:#f8fafc;padding:32px;border-radius:16px;">
        <h1 style="margin:0;color:#60a5fa;">Welcome to STUDYVERSE, ${fullName}!</h1>
        <p style="color:#cbd5e1;line-height:1.6;">
          Your student profile is verified and ready. Explore unit-wise notes, PYQs, practical files, syllabus breakdowns, and AI Exam Prep Mode.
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
  return deliverEmail({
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

export async function sendFeedbackNotificationEmails(params: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const adminEmail = extractAddress(
    process.env.SUPPORT_NOTIFY_EMAIL || process.env.SMTP_FROM || process.env.EMAIL_FROM || ""
  );
  const safeName = params.name.replace(/[<>]/g, "");
  const safeSubject = params.subject.replace(/[<>]/g, "");
  const safeMessage = params.message.replace(/[<>]/g, "").replace(/\n/g, "<br/>");

  const tasks: Promise<EmailSendResult>[] = [];

  if (adminEmail && adminEmail.includes("@")) {
    tasks.push(
      deliverEmail({
        to: adminEmail,
        subject: `[STUDYVERSE Feedback] ${safeSubject} — from ${safeName}`,
        text: `New Feedback / Support Message\nFrom: ${params.name} (${params.email})\nSubject: ${params.subject}\n\n${params.message}`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;background:#ffffff;color:#0f172a;padding:24px;border:1px solid #e2e8f0;border-radius:12px;max-width:540px;">
            <h2 style="margin:0 0 12px;color:#1d4ed8;">New Student Feedback &amp; Support Message</h2>
            <p style="margin:0 0 6px;font-size:14px;"><strong>Name:</strong> ${safeName}</p>
            <p style="margin:0 0 6px;font-size:14px;"><strong>Email:</strong> ${params.email}</p>
            <p style="margin:0 0 12px;font-size:14px;"><strong>Subject:</strong> ${safeSubject}</p>
            <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:14px;font-size:14px;color:#334155;">
              ${safeMessage}
            </div>
          </div>
        `,
      })
    );
  }

  tasks.push(
    deliverEmail({
      to: params.email,
      subject: `Thanks for your feedback — ${safeSubject} | STUDYVERSE`,
      text: `Hi ${params.name},\n\nThank you for sending your feedback ("${params.subject}") to STUDYVERSE. Our team has received your message and will review it shortly.\n\n- Team STUDYVERSE`,
      html: `
        <div style="font-family:Inter,Arial,sans-serif;background:#ffffff;color:#0f172a;padding:24px;border:1px solid #e2e8f0;border-radius:12px;max-width:540px;">
          <div style="font-size:12px;font-weight:700;letter-spacing:1.2px;color:#2563eb;text-transform:uppercase;margin-bottom:6px;">
            STUDYVERSE Support
          </div>
          <h2 style="margin:0 0 10px;font-size:19px;">Thanks for your feedback, ${safeName}!</h2>
          <p style="margin:0 0 14px;font-size:14px;color:#334155;line-height:1.6;">
            We received your message regarding <strong>${safeSubject}</strong>. Our team reviews every student suggestion and issue report.
          </p>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;font-size:13px;color:#475569;">
            ${safeMessage}
          </div>
        </div>
      `,
    })
  );

  await Promise.allSettled(tasks);
}
