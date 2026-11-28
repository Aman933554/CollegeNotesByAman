"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/providers/toast-provider";
import { trackProductEvent } from "@/components/analytics/posthog-provider";

function LoginFormContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") || "/dashboard";
  const verifiedParam = searchParams.get("verified") === "1";
  const { toast } = useToast();

  const [email, setEmail] = useState(() => {
    if (typeof window === "undefined") return "";
    return window.localStorage.getItem("studyverse-remember-email") || "";
  });
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState(false);
  const [resending, setResending] = useState(false);

  // Step 2: Login Email OTP challenge state
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [deliveryMethod, setDeliveryMethod] = useState<string>("smtp");

  const supabase = createClient();

  useEffect(() => {
    if (verifiedParam) {
      toast({
        title: "Email verified!",
        description: "Sign in with your email & password to receive your login OTP.",
        variant: "success",
      });
    }
  }, [verifiedParam, toast]);

  const handlePasswordStep = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setUnverifiedEmail(false);

    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "login",
          email: email.trim(),
          password,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        if (json.needsEmailVerification) {
          setUnverifiedEmail(true);
        }
        toast({
          title: "Sign in failed",
          description: json.error || "Check your email and password.",
          variant: "error",
        });
        return;
      }

      if (rememberMe) {
        window.localStorage.setItem("studyverse-remember-email", email.trim());
      } else {
        window.localStorage.removeItem("studyverse-remember-email");
      }

      setChallengeToken(json.challengeToken || null);
      setDeliveryMethod(json.delivery || "smtp");
      setOtpCode("");
      setOtpStep(true);
      toast({
        title: "Email verification code sent!",
        description: json.devCode
          ? `Local dev mode code: ${json.devCode}`
          : `Enter the 6-digit verification code sent to ${email.trim()}.`,
        variant: "success",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6,8}$/.test(otpCode.trim())) {
      toast({ title: "Enter the 6-digit verification code from your email", variant: "error" });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "login",
          email: email.trim(),
          password,
          code: otpCode.trim(),
          challengeToken: challengeToken || undefined,
          delivery: deliveryMethod,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        toast({ title: "Verification failed", description: json.error, variant: "error" });
        return;
      }

      await queryClient.invalidateQueries({ queryKey: ["auth-profile"] });
      trackProductEvent("login_success", { provider: "email" });
      fetch("/api/engagement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "record_login" }),
      }).catch(() => {});
      fetch("/api/engagement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ping_streak" }),
      }).catch(() => {});

      const target =
        json.redirectTo === "/onboarding" ? "/onboarding" : redirectTo || json.redirectTo || "/dashboard";
      toast({ title: "Verified! Welcome back to STUDYVERSE!", variant: "success" });
      router.push(target);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleResendLoginOtp = async () => {
    setResending(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "login",
          email: email.trim(),
          password,
          resend: true,
          challengeToken: challengeToken || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Resend failed", description: json.error, variant: "error" });
      } else {
        if (json.challengeToken) setChallengeToken(json.challengeToken);
        toast({
          title: "Verification code resent!",
          description: json.devCode
            ? `Local dev mode code: ${json.devCode}`
            : `Check ${email.trim()} inbox and Spam folder.`,
          variant: "success",
        });
      }
    } finally {
      setResending(false);
    }
  };

  const handleResendSignupVerification = async () => {
    if (!email.trim()) return;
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
        toast({ title: "Resend failed", description: json.error, variant: "error" });
      } else {
        if (typeof window !== "undefined") {
          if (json.challengeToken) {
            window.sessionStorage.setItem("sv_pending_otp_token", json.challengeToken);
          }
          if (password) {
            window.sessionStorage.setItem("sv_pending_verify_pw", password);
          }
        }
        toast({
          title: "Account verification code sent!",
          description: "Enter the 6-digit code to activate your account.",
          variant: "success",
        });
        router.push(`/auth/verify-email?email=${encodeURIComponent(email.trim())}&purpose=signup`);
      }
    } finally {
      setResending(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!supabase) {
      toast({
        title: "Google OAuth needs Supabase keys",
        description: "In Local SQLite mode, use Email & Password below!",
        variant: "info",
      });
      return;
    }

    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          redirectTo
        )}`,
      },
    });
  };

  return (
    <AuthSplitShell
      title={otpStep ? "Verify Login Email Code" : "Welcome back"}
      subtitle={
        otpStep
          ? `Two-step email security: enter the code sent to ${email}`
          : "Sign in to continue your B.Tech notes, streaks, community & AI study prep"
      }
    >
      <Card className="p-6 space-y-4">
        {!otpStep ? (
          <>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleGoogleLogin}
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              Continue with Google
            </Button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
              <span className="mx-3 text-xs text-slate-400">or sign in with email</span>
              <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            </div>

            {unverifiedEmail && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                <span>Your email is not verified yet.</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleResendSignupVerification}
                  disabled={resending}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
                  {resending ? "Sending..." : "Verify Email"}
                </Button>
              </div>
            )}

            <form onSubmit={handlePasswordStep} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aman@college.edu"
                    className="pl-9"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium">Password</label>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-blue-500 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-9 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-600 accent-blue-600"
                />
                Remember my email on this device
              </label>

              <Button type="submit" disabled={loading} className="w-full">
                <LogIn className="h-4 w-4" />
                {loading ? "Checking & Sending Email Code..." : "Continue & Verify Email"}
              </Button>
            </form>
          </>
        ) : (
          <form onSubmit={handleVerifyLoginOtp} className="space-y-4">
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
              Password verified for <strong>{email}</strong>.{" "}
              {deliveryMethod === "supabase"
                ? "Enter the OTP code sent to your inbox (check Spam folder too)."
                : "Enter the 6-digit verification code sent to your inbox (or Spam folder)."}
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium">
                <ShieldCheck className="h-3.5 w-3.5 text-blue-500" />
                Email Verification Code (OTP)
              </label>
              <Input
                required
                inputMode="numeric"
                maxLength={8}
                autoFocus
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 6-digit code"
                className="text-center font-mono text-lg tracking-[0.35em]"
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              <CheckCircle2 className="h-4 w-4" />
              {loading ? "Verifying Code..." : "Verify Code & Sign In"}
            </Button>

            <div className="flex items-center justify-between gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setOtpStep(false);
                  setOtpCode("");
                }}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Change Email
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResendLoginOtp}
                disabled={resending}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
                {resending ? "Sending..." : "Resend Code"}
              </Button>
            </div>
          </form>
        )}

        {!supabase && (
          <div className="rounded-xl border border-blue-500/25 bg-blue-500/10 p-3 text-[11px] text-slate-300 space-y-1">
            <p className="font-semibold text-blue-300">Local SQLite Mode Active</p>
            <p>
              Test Admin: <code>admin@studyverse.app</code> / <code>Admin@12345</code>
            </p>
            <p>
              Test Contributor: <code>contributor@studyverse.app</code> / <code>Contrib@12345</code>
            </p>
          </div>
        )}
      </Card>

      <p className="text-center text-xs text-slate-500">
        New to STUDYVERSE?{" "}
        <Link href="/register" className="font-semibold text-blue-500 hover:underline">
          Create Free Student Account
        </Link>
      </p>
    </AuthSplitShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-primary)]" />}>
      <LoginFormContent />
    </Suspense>
  );
}
