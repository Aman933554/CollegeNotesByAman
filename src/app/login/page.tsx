"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Lock, LogIn, Mail, RefreshCw } from "lucide-react";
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

  const supabase = createClient();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setUnverifiedEmail(false);

    try {
      if (!supabase) {
        // Local SQLite Authentication Mode
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const json = await res.json();
        if (!res.ok) {
          toast({ title: "Sign in failed", description: json.error, variant: "error" });
          return;
        }

        if (rememberMe) {
          window.localStorage.setItem("studyverse-remember-email", email);
        } else {
          window.localStorage.removeItem("studyverse-remember-email");
        }

        await queryClient.invalidateQueries({ queryKey: ["auth-profile"] });
        fetch("/api/engagement", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "ping_streak" }),
        }).catch(() => {});

        const target =
          json.profile?.onboarding_completed === false ? "/onboarding" : redirectTo;
        trackProductEvent("login_success", { provider: "email", role: json.profile?.role || "student" });
        toast({ title: "Welcome back to STUDYVERSE!", variant: "success" });
        router.push(target);
        router.refresh();
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        if (error.message.toLowerCase().includes("email not confirmed")) {
          setUnverifiedEmail(true);
        }
        toast({ title: "Sign in failed", description: error.message, variant: "error" });
        return;
      }

      if (data.user && !data.user.email_confirmed_at) {
        await supabase.auth.signOut();
        setUnverifiedEmail(true);
        toast({
          title: "Email verification required",
          description: "Please verify your email link before logging in.",
          variant: "error",
        });
        return;
      }

      if (rememberMe) {
        window.localStorage.setItem("studyverse-remember-email", email);
      } else {
        window.localStorage.removeItem("studyverse-remember-email");
      }

      let target = redirectTo;
      if (data.user) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("id", data.user.id)
          .maybeSingle();
        if (prof && prof.onboarding_completed === false) {
          target = "/onboarding";
        }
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

      toast({ title: "Welcome back to STUDYVERSE!", variant: "success" });
      router.push(target);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!supabase || !email) return;
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });
      if (error) {
        toast({ title: "Resend failed", description: error.message, variant: "error" });
      } else {
        toast({
          title: "Verification email resent",
          description: "Check your inbox and spam folder.",
          variant: "success",
        });
      }
    } finally {
      setResending(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!supabase) {
      toast({
        title: "Google OAuth needs Supabase keys",
        description: "In Local SQLite mode, use Email & Password or sign up directly!",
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
      title="Welcome back"
      subtitle="Sign in to continue your B.Tech notes, streaks, community & AI study prep"
    >
      <Card className="p-6 space-y-4">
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
              onClick={handleResendVerification}
              disabled={resending}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {resending ? "Sending..." : "Resend Link"}
            </Button>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-3.5">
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
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>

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
