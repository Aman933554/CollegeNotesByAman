"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { StudyverseLogo } from "@/components/brand/logo";
import { BackButton } from "@/components/ui/back-button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/providers/toast-provider";

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) {
      toast({ title: "Supabase not configured", variant: "error" });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (error) {
        toast({ title: "Failed", description: error.message, variant: "error" });
        return;
      }
      toast({
        title: "Reset link sent",
        description: "Check your email inbox to reset your password.",
        variant: "success",
      });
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
            <p className="mt-1 text-xs text-slate-500">
              Enter your registered email to receive a password reset link.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                className="pl-9"
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Sending..." : "Send Reset Link"}
            </Button>
          </form>
          <Link href="/login" className="block text-center text-xs text-blue-500 hover:underline">
            Back to Login
          </Link>
        </Card>
      </div>
    </div>
  );
}
