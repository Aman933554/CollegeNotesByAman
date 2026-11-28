"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { StudyverseLogo } from "@/components/brand/logo";
import { BackButton } from "@/components/ui/back-button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers/toast-provider";
import { resetPasswordSchema } from "@/lib/validations";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "verify">("email");
  const [delivery, setDelivery] = useState<string>("smtp");
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const sendResetCode = async (isResend = false) => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      toast({ title: "Enter your registered email address", variant: "error" });
      return;
    }

    if (isResend) setResending(true);
    else setLoading(true);

    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "reset",
          email: cleanEmail,
          resend: isResend,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        toast({
          title: "Could not send reset code",
          description: json.error || "Check your email address and try again.",
          variant: "error",
        });
        return;
      }

      setDelivery(String(json.delivery || "smtp"));
      setChallengeToken(json.challengeToken || null);
      if (json.delivery === "supabase") {
        toast({
          title: "Password reset link sent!",
          description: `Check ${cleanEmail} inbox (and Spam) for the reset link.`,
          variant: "success",
        });
        return;
      }

      setStep("verify");
      toast({
        title: isResend ? "Reset code resent!" : "6-digit reset code sent!",
        description: json.devCode
          ? `Local dev mode code: ${json.devCode}`
          : `Check ${cleanEmail} inbox for your 6-digit password reset code.`,
        variant: "success",
      });
    } finally {
      setLoading(false);
      setResending(false);
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendResetCode(false);
  };

  const handleVerifyAndUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6,8}$/.test(code.trim())) {
      toast({ title: "Enter the 6-digit reset code from your email", variant: "error" });
      return;
    }

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      toast({
        title: "Invalid password",
        description: parsed.error.issues[0]?.message,
        variant: "error",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "reset",
          email: email.trim(),
          code: code.trim(),
          password,
          confirmPassword,
          challengeToken: challengeToken || undefined,
          delivery,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        toast({ title: "Reset failed", description: json.error, variant: "error" });
        return;
      }

      await queryClient.invalidateQueries({ queryKey: ["auth-profile"] });
      toast({
        title: "Password updated successfully!",
        description: json.signedIn
          ? "You are now signed in with your new password."
          : "You can now sign in with your new password.",
        variant: "success",
      });
      router.push(json.signedIn ? json.redirectTo || "/dashboard" : "/login");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] px-4 py-12">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <BackButton fallbackHref="/login" />
          <StudyverseLogo href="/" />
        </div>
        <Card className="p-6 space-y-4">
          <div>
            <h1 className="text-xl font-bold">Reset Password</h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {step === "email"
                ? "Enter your registered email to receive a 6-digit verification code."
                : `Enter the 6-digit code sent to ${email} and choose a new password.`}
            </p>
          </div>

          {step === "email" ? (
            <form onSubmit={handleRequestSubmit} className="space-y-3">
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="pl-9"
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? "Sending Reset Code..." : "Send 6-Digit Reset Code"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyAndUpdate} className="space-y-3.5">
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                Reset code sent to <strong>{email}</strong>. Check your Inbox (or Spam) and enter it below.
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-medium">
                  <ShieldCheck className="h-3.5 w-3.5 text-blue-500" />
                  6-Digit Reset Code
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

              <div>
                <label className="mb-1 block text-xs font-medium">New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars, 1 uppercase, 1 number"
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

              <div>
                <label className="mb-1 block text-xs font-medium">Confirm New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    required
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="pl-9"
                  />
                </div>
              </div>

              <Button type="submit" disabled={loading} className="w-full">
                <CheckCircle2 className="h-4 w-4" />
                {loading ? "Updating Password..." : "Reset Password & Sign In"}
              </Button>

              <div className="flex items-center justify-between pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setStep("email");
                    setCode("");
                  }}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Change Email
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => sendResetCode(true)}
                  disabled={resending}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
                  {resending ? "Sending..." : "Resend Code"}
                </Button>
              </div>
            </form>
          )}

          <Link href="/login" className="block text-center text-xs text-blue-500 hover:underline">
            Back to Login
          </Link>
        </Card>
      </div>
    </div>
  );
}
