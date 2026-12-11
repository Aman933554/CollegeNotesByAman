"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Award, Copy, Gift, Trophy, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShareMenu } from "@/components/share/share-menu";
import { useToast } from "@/components/providers/toast-provider";
import { SupabaseSetupBanner } from "@/components/setup/supabase-setup-banner";
import { formatDate } from "@/lib/utils";
import type { ReferralItem } from "@/types/database";

export default function ReferralsPage() {
  const { toast } = useToast();

  const { data, isLoading, error } = useQuery<{
    configured: boolean;
    referralCode: string | null;
    points: number;
    referrals: ReferralItem[];
    rewards: Array<{ id: string; points: number; description: string; created_at: string }>;
    leaderboard: Array<{ id: string; full_name: string; college_name: string | null; count: number; points: number }>;
  }>({
    queryKey: ["referrals-hub"],
    queryFn: async () => {
      const res = await fetch("/api/referrals");
      if (!res.ok) throw new Error("Sign in required");
      return res.json();
    },
  });

  const code = data?.referralCode || "";
  const invitePath = code ? `/register?ref=${code}` : "/register";

  const copyCode = async () => {
    if (!code) return;
    await navigator.clipboard.writeText(`${window.location.origin}${invitePath}`);
    toast({ title: "Referral invite link copied!", variant: "success" });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Referrals & StudyVerse Rewards
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Invite classmates to STUDYVERSE. Every verified signup using your code awards +50 StudyVerse Points!
        </p>
      </div>

      {data && !data.configured && <SupabaseSetupBanner />}

      {error ? (
        <Card className="p-6 text-center">
          <p className="text-sm font-medium">
            Please sign in to view your Referral Code, invites, and StudyVerse Points.
          </p>
          <Link href="/login?redirectTo=%2Freferrals" className="mt-3 inline-block">
            <Button>Sign In</Button>
          </Link>
        </Card>
      ) : (
        <>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs text-slate-500">Your Referral Code</p>
          <div className="mt-2 flex items-center justify-between">
            <span className="font-mono text-xl font-bold text-blue-500">
              {code || (isLoading ? "..." : "Sign in")}
            </span>
            {code && (
              <Button size="sm" variant="outline" onClick={copyCode}>
                <Copy className="h-3.5 w-3.5" /> Copy Link
              </Button>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-slate-500">Successful Referrals</p>
          <p className="mt-2 text-2xl font-bold text-emerald-500">
            {data?.referrals.length ?? 0}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-slate-500">Total StudyVerse Points</p>
          <p className="mt-2 text-2xl font-bold text-violet-500">{data?.points ?? 0} pts</p>
        </Card>
      </div>

      {code && (
        <Card className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Gift className="h-5 w-5 text-violet-500" /> Invite Your Batchmates
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Share via WhatsApp, Telegram, or copy your personal invite link.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ShareMenu title="Join me on STUDYVERSE (Notes, PYQs & AI Tutor)" path={invitePath} />
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Users className="h-4 w-4 text-blue-500" /> Friends You Invited
          </h2>
          {(data?.referrals ?? []).length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No referrals yet. Share your referral link to climb the leaderboard!
            </p>
          ) : (
            data?.referrals.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-xl border border-slate-200/70 p-3 dark:border-slate-800"
              >
                <div>
                  <p className="text-sm font-semibold">{r.referred_user?.full_name || "Student"}</p>
                  <p className="text-xs text-slate-500">
                    {r.referred_user?.college_name || "B.Tech"} · {formatDate(r.created_at)}
                  </p>
                </div>
                <Badge variant="success">+{r.points_awarded} pts</Badge>
              </div>
            ))
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Trophy className="h-4 w-4 text-amber-400" /> Referral Leaderboard
          </h2>
          {(data?.leaderboard ?? []).length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              Leaderboard populates automatically from verified referrals.
            </p>
          ) : (
            data?.leaderboard.map((row, idx) => (
              <div
                key={row.id}
                className="flex items-center justify-between rounded-xl border border-slate-200/70 p-3 dark:border-slate-800"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600/15 text-xs font-bold text-blue-400">
                    #{idx + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{row.full_name}</p>
                    <p className="text-xs text-slate-500">{row.college_name || "B.Tech Student"}</p>
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant="violet">{row.count} invites</Badge>
                </div>
              </div>
            ))
          )}
        </Card>
      </div>

      {(data?.rewards ?? []).length > 0 && (
        <Card className="p-5 space-y-2">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Award className="h-4 w-4 text-emerald-500" /> Reward History
          </h2>
          {data?.rewards.map((rw) => (
            <div key={rw.id} className="flex justify-between text-xs py-1">
              <span>{rw.description}</span>
              <span className="font-semibold text-emerald-500">+{rw.points} pts</span>
            </div>
          ))}
        </Card>
      )}
        </>
      )}
    </div>
  );
}
