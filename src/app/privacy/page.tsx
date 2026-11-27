import Link from "next/link";
import { StudyverseLogo } from "@/components/brand/logo";
import { BackButton } from "@/components/ui/back-button";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BackButton fallbackHref="/" />
            <StudyverseLogo href="/" />
          </div>
          <Link href="/register"><Button size="sm" variant="outline">Back to Sign Up</Button></Link>
        </div>
        <Card className="p-6 sm:p-8 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Privacy Policy</h1>
          <p>We collect only the academic and account details you provide (name, email, college, university, state, branch, year, semester, and learning interests) to personalize your STUDYVERSE experience.</p>
          <p>Your account is protected by Supabase Auth and PostgreSQL Row Level Security (RLS). You can update your profile anytime from your Account page.</p>
        </Card>
      </div>
    </div>
  );
}
