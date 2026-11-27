"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Gift, UserPlus } from "lucide-react";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { useAcademicCatalog } from "@/hooks/use-academic-catalog";
import { useToast } from "@/components/providers/toast-provider";
import { registerSchema } from "@/lib/validations";
import { trackProductEvent } from "@/components/analytics/posthog-provider";

function getPasswordStrength(pw: string): { label: string; score: number; color: string } {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { label: "Weak", score, color: "bg-rose-500" };
  if (score === 2) return { label: "Fair", score, color: "bg-amber-500" };
  if (score === 3) return { label: "Good", score, color: "bg-blue-500" };
  return { label: "Strong", score, color: "bg-emerald-500" };
}

function RegisterFormContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { data: catalog } = useAcademicCatalog();
  const supabase = createClient();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    collegeName: "",
    university: "AKTU",
    state: "Uttar Pradesh",
    branchId: "",
    academicYearId: "",
    semesterId: "",
    referralCode: searchParams.get("ref") || "",
    acceptTerms: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const filteredSemesters = useMemo(() => {
    const sems = catalog?.semesters ?? [];
    return form.academicYearId
      ? sems.filter((s) => s.academic_year_id === form.academicYearId)
      : sems;
  }, [catalog?.semesters, form.academicYearId]);

  const strength = getPasswordStrength(form.password);

  const handleGoogleSignUp = async () => {
    if (!supabase) {
      toast({
        title: "Google OAuth needs Supabase keys",
        description: "In Local SQLite mode, register with Email & Password below!",
        variant: "info",
      });
      return;
    }
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
      },
    });
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      const firstErr = parsed.error.issues[0]?.message || "Check registration fields";
      toast({ title: "Validation error", description: firstErr, variant: "error" });
      return;
    }

    setLoading(true);
    try {
      if (!supabase) {
        // Local SQLite Real Database Registration
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const json = await res.json();
        if (!res.ok) {
          toast({ title: "Registration failed", description: json.error, variant: "error" });
          return;
        }
        await queryClient.invalidateQueries({ queryKey: ["auth-profile"] });
        trackProductEvent("signup_completed", { provider: "email", hasReferral: Boolean(form.referralCode) });
        toast({
          title: "Account created!",
          description: "Complete your 7-step personalized onboarding.",
          variant: "success",
        });
        router.push("/onboarding");
        router.refresh();
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
          data: {
            full_name: form.fullName,
            college_name: form.collegeName,
            university: form.university,
            state: form.state,
            branch_id: form.branchId,
            academic_year_id: form.academicYearId,
            semester_id: form.semesterId,
            referred_by_code: form.referralCode.trim().toUpperCase(),
            terms_accepted: "true",
          },
        },
      });

      if (error) {
        toast({ title: "Registration failed", description: error.message, variant: "error" });
        return;
      }

      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        toast({
          title: "Email already registered",
          description: "An account with this email already exists. Please sign in or reset your password.",
          variant: "info",
        });
        return;
      }

      if (data.session) {
        await queryClient.invalidateQueries({ queryKey: ["auth-profile"] });
        trackProductEvent("signup_completed", { provider: "email", hasReferral: Boolean(form.referralCode) });
        toast({
          title: "Account created!",
          description: "Let's complete your personalized onboarding.",
          variant: "success",
        });
        router.push("/onboarding");
      } else {
        trackProductEvent("signup_verification_sent", { provider: "email" });
        toast({
          title: "Verification email sent!",
          description: "Check your inbox and click the verification link to activate login.",
          variant: "success",
        });
        router.push(`/auth/verify-email?email=${encodeURIComponent(form.email)}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      title="Create Your Free Account"
      subtitle="Join STUDYVERSE for personalized B.Tech notes, PYQs, streaks, and AI Exam Prep"
    >
      <Card className="p-6 space-y-4">
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={handleGoogleSignUp}
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          Sign up with Google
        </Button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          <span className="mx-3 text-xs text-slate-400">or register with email</span>
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
        </div>

        <form onSubmit={handleRegister} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Full Name *</label>
              <Input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Aman Sharma"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Email Address *</label>
              <Input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="aman@college.edu"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Password *</label>
              <div className="relative">
                <Input
                  required
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min 8 chars, 1 upper, 1 num"
                  className="pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-2.5 text-slate-400"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {form.password && (
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex flex-1 gap-1">
                    {[1, 2, 3, 4].map((idx) => (
                      <div
                        key={idx}
                        className={`h-1 flex-1 rounded-full ${idx <= strength.score ? strength.color : "bg-slate-700"
                          }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] font-medium text-slate-400">{strength.label}</span>
                </div>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Confirm Password *</label>
              <Input
                required
                type={showPassword ? "text" : "password"}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Re-enter password"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">College Name *</label>
              <Input
                required
                value={form.collegeName}
                onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
                placeholder="e.g. KIET / JSS"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">University *</label>
              <Input
                required
                value={form.university}
                onChange={(e) => setForm({ ...form, university: e.target.value })}
                placeholder="AKTU"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">State *</label>
              <Input
                required
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                placeholder="Uttar Pradesh"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Branch *</label>
              <Select
                required
                value={form.branchId}
                onChange={(e) => setForm({ ...form, branchId: e.target.value })}
              >
                <option value="">Select Branch</option>
                {(catalog?.branches ?? []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.short_name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Academic Year *</label>
              <Select
                required
                value={form.academicYearId}
                onChange={(e) =>
                  setForm({ ...form, academicYearId: e.target.value, semesterId: "" })
                }
              >
                <option value="">Select Year</option>
                {(catalog?.academicYears ?? []).map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Current Semester *</label>
              <Select
                required
                value={form.semesterId}
                onChange={(e) => setForm({ ...form, semesterId: e.target.value })}
              >
                <option value="">Select Sem</option>
                {filteredSemesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-medium">
              <Gift className="h-3.5 w-3.5 text-violet-400" /> Referral Code (Optional)
            </label>
            <Input
              value={form.referralCode}
              onChange={(e) => setForm({ ...form, referralCode: e.target.value })}
              placeholder="e.g. SV-ADMIN1"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200/70 p-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
            <input
              type="checkbox"
              checked={form.acceptTerms}
              onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded accent-blue-600"
            />
            <span>
              I accept the{" "}
              <Link href="/terms" className="font-semibold text-blue-500 underline">
                Terms & Conditions
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="font-semibold text-blue-500 underline">
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          <Button type="submit" disabled={loading} className="w-full">
            <UserPlus className="h-4 w-4" />
            {loading ? "Creating Account..." : "Create Free Account"}
          </Button>
        </form>
      </Card>

      <p className="text-center text-xs text-slate-500">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-blue-500 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthSplitShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-primary)]" />}>
      <RegisterFormContent />
    </Suspense>
  );
}
