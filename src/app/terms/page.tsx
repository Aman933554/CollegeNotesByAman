import Link from "next/link";
import { StudyverseLogo } from "@/components/brand/logo";
import { BackButton } from "@/components/ui/back-button";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function TermsPage() {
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Terms & Conditions</h1>
          <p>STUDYVERSE provides educational notes, PYQs, syllabus explorers, community Q&A, and AI study assistance strictly for academic learning.</p>
          <p>Contributors must only upload study materials they have the right to share. Copyrighted commercial textbooks or abusive community posts are subject to removal and account suspension.</p>
          <p>Referral rewards and StudyVerse Points are earned exclusively through legitimate peer signups and engagement activities.</p>
        </Card>
      </div>
    </div>
  );
}
