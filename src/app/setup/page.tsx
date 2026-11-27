import Link from "next/link";
import { CheckCircle2, Database, KeyRound, ShieldCheck, Terminal } from "lucide-react";
import { StudyverseLogo } from "@/components/brand/logo";
import { BackButton } from "@/components/ui/back-button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  isGeminiConfigured,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/env";

export const dynamic = "force-dynamic";

export default function SetupPage() {
  const supabaseOk = isSupabaseConfigured();
  const adminOk = isSupabaseAdminConfigured();
  const geminiOk = isGeminiConfigured();

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BackButton fallbackHref="/" />
            <StudyverseLogo href="/" />
          </div>
          <Link href="/">
            <Button variant="outline" size="sm">Back Home</Button>
          </Link>
        </div>

        <Card className="p-6 sm:p-8">
          <Badge>Environment & Backend Setup</Badge>
          <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
            STUDYVERSE Production Setup Checklist
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            STUDYVERSE uses real Supabase Auth, PostgreSQL (with Row Level Security),
            Supabase Storage, and server-side Google Gemini AI.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              <p className="text-xs text-slate-500">Active Database</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                {supabaseOk ? "Supabase Cloud" : "Local SQLite (data/studyverse.db)"}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              <p className="text-xs text-slate-500">Service Role (Server)</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                <ShieldCheck className={`h-4 w-4 ${adminOk ? "text-emerald-500" : "text-amber-500"}`} />
                {adminOk ? "Configured" : "Optional / Recommended"}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              <p className="text-xs text-slate-500">Gemini AI API</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                <KeyRound className={`h-4 w-4 ${geminiOk ? "text-emerald-500" : "text-amber-500"}`} />
                {geminiOk ? "Live" : "Demo Mode"}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4 text-sm">
            <div className="rounded-xl bg-slate-100/70 p-4 dark:bg-slate-900/70">
              <h2 className="flex items-center gap-2 font-semibold">
                <Database className="h-4 w-4 text-blue-500" /> 1. Create Supabase Project & Run Migrations
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                In your Supabase SQL Editor, execute these files in order:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 font-mono text-xs">
                <li>supabase/migrations/001_initial_schema.sql</li>
                <li>supabase/migrations/002_rls_and_storage.sql</li>
                <li>supabase/migrations/003_seed_academic_data.sql</li>
              </ul>
            </div>

            <div className="rounded-xl bg-slate-100/70 p-4 dark:bg-slate-900/70">
              <h2 className="flex items-center gap-2 font-semibold">
                <Terminal className="h-4 w-4 text-violet-500" /> 2. Configure <code>.env.local</code>
              </h2>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-slate-200">
                {`NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
GEMINI_API_KEY=YOUR_GEMINI_API_KEY`}
              </pre>
            </div>

            <div className="rounded-xl bg-slate-100/70 p-4 dark:bg-slate-900/70">
              <h2 className="font-semibold">3. Promote Your First Admin Account</h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Register normally at <code>/register</code>, then run this SQL in Supabase SQL Editor:
              </p>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-emerald-300">
                {`UPDATE public.profiles
SET role = 'admin',
    role_id = (SELECT id FROM public.roles WHERE name = 'admin')
WHERE email = 'your-admin-email@example.com';`}
              </pre>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
