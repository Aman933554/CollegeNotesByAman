"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { StudyverseLogo } from "@/components/brand/logo";
import { BackButton } from "@/components/ui/back-button";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { useAcademicCatalog } from "@/hooks/use-academic-catalog";
import { useAuthProfile } from "@/hooks/use-auth-profile";
import { useToast } from "@/components/providers/toast-provider";

const INTEREST_OPTIONS = [
  "Data Structures & Algorithms",
  "Machine Learning & AI",
  "Web & Full-Stack Development",
  "Database Systems (DBMS)",
  "Operating Systems & Networks",
  "Deep Learning & NLP",
  "AKTU University Exam Prep",
  "GATE & Placement Prep",
  "Cloud & DevOps",
];

export default function OnboardingPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { profile } = useAuthProfile();
  const { data: catalog } = useAcademicCatalog();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  const [draft, setDraft] = useState<{
    full_name?: string;
    bio?: string;
    college_name?: string;
    university?: string;
    state?: string;
    branch_id?: string;
    academic_year_id?: string;
    semester_id?: string;
    interests: string[];
  }>({ interests: ["Data Structures & Algorithms", "AKTU University Exam Prep"] });

  const fullName = draft.full_name ?? profile?.full_name ?? "";
  const bio = draft.bio ?? profile?.bio ?? "";
  const collegeName = draft.college_name ?? profile?.college_name ?? "";
  const university = draft.university ?? profile?.university ?? "AKTU";
  const state = draft.state ?? profile?.state ?? "Uttar Pradesh";
  const branchId = draft.branch_id ?? profile?.branch_id ?? "";
  const academicYearId = draft.academic_year_id ?? profile?.academic_year_id ?? "";
  const semesterId = draft.semester_id ?? profile?.semester_id ?? "";

  const filteredSemesters = useMemo(() => {
    const sems = catalog?.semesters ?? [];
    return academicYearId ? sems.filter((s) => s.academic_year_id === academicYearId) : sems;
  }, [catalog?.semesters, academicYearId]);

  const toggleInterest = (item: string) => {
    setDraft((prev) => ({
      ...prev,
      interests: prev.interests.includes(item)
        ? prev.interests.filter((x) => x !== item)
        : [...prev.interests, item],
    }));
  };

  const handleComplete = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          bio,
          college_name: collegeName,
          university,
          state,
          branch_id: branchId || null,
          academic_year_id: academicYearId || null,
          semester_id: semesterId || null,
          interests: draft.interests,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Onboarding failed", description: json.error, variant: "error" });
        return;
      }
      toast({
        title: "Welcome to STUDYVERSE!",
        description: "Earned +20 StudyVerse Points & Onboarded Scholar badge!",
        variant: "success",
      });
      router.push("/dashboard");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const progress = Math.round((step / 7) * 100);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BackButton fallbackHref="/dashboard" />
            <StudyverseLogo href="/" />
          </div>
          <span className="text-xs font-semibold text-blue-500">Step {step} of 7</span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            style={{ width: `${progress}%` }}
            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-600 transition-all duration-300"
          />
        </div>

        <motion.div
          key={step}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.2 }}
        >
          <Card className="p-6 sm:p-8 space-y-5">
            {step === 1 && (
              <>
                <h1 className="text-xl font-bold">Step 1: Personal Details</h1>
                <p className="text-xs text-slate-500">Tell us how you should appear in study groups and leaderboards.</p>
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium">Full Name</label>
                    <Input
                      value={fullName}
                      onChange={(e) => setDraft({ ...draft, full_name: e.target.value })}
                      placeholder="Aman Sharma"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Short Bio</label>
                    <Textarea
                      value={bio}
                      onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                      placeholder="e.g. 3rd Year CSE student preparing for semester exams and ML projects..."
                    />
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h1 className="text-xl font-bold">Step 2: College & University</h1>
                <p className="text-xs text-slate-500">We use this to prioritize your university syllabus and PYQs.</p>
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium">College Name</label>
                    <Input
                      value={collegeName}
                      onChange={(e) => setDraft({ ...draft, college_name: e.target.value })}
                      placeholder="e.g. KIET Group of Institutions"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium">University</label>
                      <Input
                        value={university}
                        onChange={(e) => setDraft({ ...draft, university: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">State</label>
                      <Input
                        value={state}
                        onChange={(e) => setDraft({ ...draft, state: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h1 className="text-xl font-bold">Step 3: Select Your Branch</h1>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(catalog?.branches ?? []).map((b) => (
                    <button
                      type="button"
                      key={b.id}
                      onClick={() => setDraft({ ...draft, branch_id: b.id })}
                      className={`rounded-2xl border p-4 text-left transition ${
                        branchId === b.id
                          ? "border-blue-500 bg-blue-600/15"
                          : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <p className="font-bold text-sm">{b.short_name}</p>
                      <p className="mt-1 text-xs text-slate-500">{b.name}</p>
                    </button>
                  ))}
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <h1 className="text-xl font-bold">Step 4: Select Academic Year</h1>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(catalog?.academicYears ?? []).map((y) => (
                    <button
                      type="button"
                      key={y.id}
                      onClick={() =>
                        setDraft({ ...draft, academic_year_id: y.id, semester_id: "" })
                      }
                      className={`rounded-2xl border p-4 text-left transition ${
                        academicYearId === y.id
                          ? "border-blue-500 bg-blue-600/15"
                          : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <p className="font-bold text-sm">{y.name}</p>
                      <p className="mt-1 text-xs text-slate-500">{y.description}</p>
                    </button>
                  ))}
                </div>
              </>
            )}

            {step === 5 && (
              <>
                <h1 className="text-xl font-bold">Step 5: Select Current Semester</h1>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {filteredSemesters.map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => setDraft({ ...draft, semester_id: s.id })}
                      className={`rounded-2xl border p-4 text-center transition ${
                        semesterId === s.id
                          ? "border-violet-500 bg-violet-600/15"
                          : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <p className="font-bold text-sm">{s.name}</p>
                      <p className="mt-1 text-[11px] uppercase text-slate-500">{s.term_type}</p>
                    </button>
                  ))}
                </div>
              </>
            )}

            {step === 6 && (
              <>
                <h1 className="text-xl font-bold">Step 6: Learning Interests</h1>
                <p className="text-xs text-slate-500">Select topics you want prioritized on your dashboard.</p>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((item) => {
                    const selected = draft.interests.includes(item);
                    return (
                      <button
                        type="button"
                        key={item}
                        onClick={() => toggleInterest(item)}
                        className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                          selected
                            ? "border-blue-500 bg-blue-600 text-white"
                            : "border-slate-200 dark:border-slate-800"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {step === 7 && (
              <>
                <div className="flex items-center gap-2 text-emerald-500">
                  <Sparkles className="h-5 w-5" />
                  <h1 className="text-xl font-bold">Step 7: Ready to Launch!</h1>
                </div>
                <p className="text-xs text-slate-500">
                  Review your setup below. Completing onboarding awards +20 StudyVerse Points and unlocks your personalized dashboard.
                </p>
                <div className="rounded-xl border border-slate-200 p-4 text-xs space-y-1.5 dark:border-slate-800">
                  <p><strong>Name:</strong> {fullName || "Student"}</p>
                  <p><strong>College:</strong> {collegeName || "Not set"} ({university}, {state})</p>
                  <p><strong>Interests:</strong> {draft.interests.join(", ")}</p>
                </div>
              </>
            )}

            <div className="flex items-center justify-between pt-3">
              <Button
                type="button"
                variant="outline"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              {step < 7 ? (
                <Button type="button" onClick={() => setStep((s) => Math.min(7, s + 1))}>
                  Next <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="button" onClick={handleComplete} disabled={saving}>
                  <CheckCircle2 className="h-4 w-4" />
                  {saving ? "Completing..." : "Complete & Go to Dashboard"}
                </Button>
              )}
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
