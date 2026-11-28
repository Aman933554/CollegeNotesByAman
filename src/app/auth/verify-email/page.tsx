"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, MailCheck, RefreshCw, ShieldCheck } from "lucide-react";
import { StudyverseLogo } from "@/components/brand/logo";
import { BackButton } from "@/components/ui/back-button";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/providers/toast-provider";
import { trackProductEvent } from "@/components/analytics/posthog-provider";

function VerifyEmailContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";
  const initialDelivery = searchParams.get("delivery") || "smtp";
  const [email, setEmail] = useState(initialEmail);
  const [delivery, setDelivery] = useState(initialDelivery);
  const [alreadyVerified, setAlreadyVerified] = useState(false);
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const { toast } = useToast();

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast({ title: "Enter your registered email address", variant: "error" });
      return;
    }
    if (!/^\d{6,8}$/.test(code.trim())) {
      toast({ title: "Enter the 6-digit verification code from your email", variant: "error" });
      return;
    }

    setVerifying(true);
    try {
      const pendingPassword =
        typeof window !== "undefined" ? window.sessionStorage.getItem("sv_pending_verify_pw") : null;
      const challengeToken =
        typeof window !== "undefined" ? window.sessionStorage.getItem("sv_pending_otp_token") : null;
      const delivery =
        typeof window !== "undefined" ? window.sessionStorage.getItem("sv_pending_otp_delivery") : null;

      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "signup",
          email: email.trim(),
          code: code.trim(),
          password: pendingPassword || undefined,
          challengeToken: challengeToken || undefined,
          delivery: delivery || undefined,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        toast({ title: "Verification failed", description: json.error, variant: "error" });
        return;
      }

      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem("sv_pending_verify_pw");
        window.sessionStorage.removeItem("sv_pending_otp_token");
        window.sessionStorage.removeItem("sv_pending_otp_delivery");
      }

      await queryClient.invalidateQueries({ queryKey: ["auth-profile"] });
      trackProductEvent("signup_completed", { provider: "email" });
      toast({
        title: "Email verified & account activated!",
        description: json.signedIn
          ? "Welcome to STUDYVERSE! Completing your setup..."
          : "You can now sign in with your verified email & password.",
        variant: "success",
      });
      router.push(json.redirectTo || "/login?verified=1");
      router.refresh();
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      toast({ title: "Enter your email address first", variant: "error" });
      return;
    }

    setResending(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "signup",
          email: email.trim(),
          resend: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = String(json.error || "Resend failed");
        if (msg.toLowerCase().includes("already verified")) {
          setAlreadyVerified(true);
          toast({
            title: "Email already verified!",
            description: "Your account is active. Click Sign In to receive your login OTP.",
            variant: "success",
          });
          return;
        }
        toast({ title: "Resend failed", description: msg, variant: "error" });
      } else {
        if (json.delivery) setDelivery(String(json.delivery));
        if (typeof window !== "undefined" && json.challengeToken) {
          window.sessionStorage.setItem("sv_pending_otp_token", json.challengeToken);
        }
        toast({
          title:
            json.delivery === "supabase"
              ? "Verification email resent!"
              : "Verification code resent!",
          description: json.devCode
            ? `Local dev mode code: ${json.devCode}`
            : json.delivery === "supabase"
              ? `Check ${email.trim()} inbox & Spam folder for the verification link.`
              : `Check ${email.trim()} inbox & Spam folder for the 6-digit code.`,
          variant: "success",
        });
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] px-4 py-12">
      <div className="w-full max-w-md space-y-5 text-center">
        <div className="flex items-center justify-between">
          <BackButton fallbackHref="/register" />
          <StudyverseLogo href="/" />
        </div>
        <Card className="space-y-4 p-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-500">
            <MailCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold">
            {alreadyVerified ? "Email Already Verified!" : "Verify Your Email to Activate Account"}
          </h1>
          {alreadyVerified ? (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-emerald-600 dark:text-emerald-300">
                <strong>{email}</strong> is already verified and active! Sign in with your email &amp; password to continue.
              </p>
              <Link href="/login?verified=1" className="block">
                <Button className="w-full">
                  <CheckCircle2 className="h-4 w-4" />
                  Proceed to Login
                </Button>
              </Link>
            </div>
          ) : (
            <>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {delivery === "supabase"
                  ? "We sent a confirmation link"
                  : "We sent a 6-digit verification code"}{" "}
                {email ? (
                  <>
                    to <strong className="text-slate-900 dark:text-white">{email}</strong>
                  </>
                ) : (
                  "to your registered email address"
                )}
                .{" "}
                {delivery === "supabase"
                  ? "Click the link in your inbox (or Spam folder), or enter the 8-digit code below if included."
                  : "Enter the code below (check Inbox or Spam folder) to activate your account."}
              </p>

              <form onSubmit={handleVerifyCode} className="space-y-3 pt-1 text-left">
                {!initialEmail && (
                  <div>
                    <label className="mb-1 block text-xs font-medium">Registered Email</label>
                    <Input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your registered email..."
                    />
                  </div>
                )}
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-medium">
                    <ShieldCheck className="h-3.5 w-3.5 text-blue-500" />
                    6-Digit Verification Code
                  </label>
                  <Input
                    required
                    inputMode="numeric"
                    maxLength={8}
                    autoFocus
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="Enter 6-digit code"
                    className="text-center font-mono text-lg tracking-[0.35em]"
                  />
                </div>

                <Button type="submit" className="w-full" disabled={verifying}>
                  <CheckCircle2 className="h-4 w-4" />
                  {verifying ? "Verifying Code..." : "Verify Email & Activate Account"}
                </Button>
              </form>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={handleResend}
                disabled={resending}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
                {resending ? "Resending Code..." : "Resend Verification Code"}
              </Button>
            </>
          )}

          <div className="flex justify-center gap-3 pt-1">
            <Link href="/login">
              <Button size="sm" variant="ghost">Back to Login</Button>
            </Link>
            <Link href="/">
              <Button size="sm" variant="outline">Back Home</Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-primary)]" />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
