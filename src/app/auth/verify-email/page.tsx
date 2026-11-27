"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MailCheck, RefreshCw } from "lucide-react";
import { StudyverseLogo } from "@/components/brand/logo";
import { BackButton } from "@/components/ui/back-button";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/providers/toast-provider";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";
  const [email, setEmail] = useState(initialEmail);
  const [resending, setResending] = useState(false);
  const { toast } = useToast();
  const supabase = createClient();

  const handleResend = async () => {
    if (!supabase) {
      toast({
        title: "Verification inactive in Local SQLite mode",
        description: "Sign in directly with your registered email and password.",
        variant: "info",
      });
      return;
    }
    if (!email.trim()) {
      toast({ title: "Enter your email address first", variant: "error" });
      return;
    }

    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });
      if (error) {
        toast({ title: "Resend failed", description: error.message, variant: "error" });
      } else {
        toast({
          title: "Verification link resent!",
          description: `Check ${email.trim()} inbox & Spam folder.`,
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
          <BackButton fallbackHref="/login" />
          <StudyverseLogo href="/" />
        </div>
        <Card className="space-y-4 p-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-500">
            <MailCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold">Verify Your Email to Activate Account</h1>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            We sent a verification link{" "}
            {email ? (
              <>
                to <strong className="text-slate-900 dark:text-white">{email}</strong>
              </>
            ) : (
              "to your registered email address"
            )}
            . Click the link in your inbox (or Spam folder) to confirm your email before logging in.
          </p>

          <div className="space-y-2 pt-1 text-left">
            {!initialEmail && (
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your registered email to resend..."
              />
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              onClick={handleResend}
              disabled={resending}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
              {resending ? "Resending Verification Link..." : "Resend Verification Email"}
            </Button>
          </div>

          <div className="flex justify-center gap-3 pt-2">
            <Link href="/login">
              <Button size="sm">Proceed to Login</Button>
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
