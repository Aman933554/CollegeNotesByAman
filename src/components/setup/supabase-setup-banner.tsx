import Link from "next/link";
import { AlertTriangle, Database, Terminal } from "lucide-react";

export function SupabaseSetupBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div className="glass-card rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 md:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-500">
          <Database className="h-5 w-5" />
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-amber-100">
              Supabase Backend Credentials Not Configured
            </h3>
          </div>
          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            STUDYVERSE is wired for real Supabase Auth, PostgreSQL, and Storage. Add{" "}
            <code className="rounded bg-slate-900/10 px-1.5 py-0.5 font-mono text-[11px] dark:bg-slate-950/60">
              NEXT_PUBLIC_SUPABASE_URL
            </code>{" "}
            and{" "}
            <code className="rounded bg-slate-900/10 px-1.5 py-0.5 font-mono text-[11px] dark:bg-slate-950/60">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            in <code className="font-mono text-[11px]">.env.local</code> and run the SQL
            migrations in <code className="font-mono text-[11px]">supabase/migrations/</code>.
          </p>
          {!compact && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/setup"
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
              >
                <Terminal className="h-3.5 w-3.5" />
                View Setup Guide
              </Link>
              <Link
                href="/ai-assistant"
                className="text-xs font-medium text-blue-600 underline-offset-4 hover:underline dark:text-blue-400"
              >
                Try AI Study Assistant Demo →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
