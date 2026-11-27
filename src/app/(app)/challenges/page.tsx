"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, CheckCircle2, Flame, Sparkles, Target, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers/toast-provider";
import { useAuthProfile } from "@/hooks/use-auth-profile";
import { SupabaseSetupBanner } from "@/components/setup/supabase-setup-banner";
import type { UserAchievement, UserStreak } from "@/types/database";

const DAILY_QUESTIONS = [
  {
    q: "What is the worst-case time complexity of inserting into an AVL Tree?",
    options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
    answer: 1,
  },
  {
    q: "Which normal form eliminates transitive dependencies?",
    options: ["1NF", "2NF", "3NF", "UNF"],
    answer: 2,
  },
  {
    q: "Which scheduling algorithm can cause starvation for long processes?",
    options: ["Round Robin", "FCFS", "Shortest Job First (SJF)", "FIFO"],
    answer: 2,
  },
  {
    q: "In Machine Learning, L1 regularization (Lasso) tends to produce:",
    options: ["Sparse weights", "Infinite variance", "Zero bias always", "Non-linear kernels"],
    answer: 0,
  },
  {
    q: "Which transport layer protocol provides reliable, ordered byte-stream delivery?",
    options: ["UDP", "ICMP", "TCP", "ARP"],
    answer: 2,
  },
];

export default function ChallengesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { authenticated } = useAuthProfile();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submittedScore, setSubmittedScore] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data } = useQuery<{
    configured: boolean;
    streak: UserStreak | null;
    achievements: UserAchievement[];
    leaderboard: Array<{
      id: string;
      full_name: string;
      college_name: string | null;
      points: number;
      branch?: { code: string; short_name: string } | null;
    }>;
  }>({
    queryKey: ["engagement-hub"],
    queryFn: () => fetch("/api/engagement").then((r) => r.json()),
  });

  const handleSubmitQuiz = async (challengeType: "daily_quiz" | "weekly_challenge") => {
    if (!authenticated) {
      toast({ title: "Sign in to submit quiz & earn points", variant: "info" });
      return;
    }

    const score = DAILY_QUESTIONS.reduce(
      (acc, q, idx) => acc + (answers[idx] === q.answer ? 1 : 0),
      0
    );
    setSubmitting(true);
    try {
      const res = await fetch("/api/engagement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_quiz",
          challenge_type: challengeType,
          challenge_key: new Date().toISOString().slice(0, 10),
          subject_code: "BTECH-CORE",
          score,
          total_questions: DAILY_QUESTIONS.length,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Quiz notice", description: json.error, variant: "info" });
        setSubmittedScore(score);
        return;
      }
      setSubmittedScore(score);
      toast({
        title: `Quiz Submitted: ${score}/${DAILY_QUESTIONS.length}`,
        description: `Earned +${json.pointsAwarded} StudyVerse Points!`,
        variant: "success",
      });
      queryClient.invalidateQueries({ queryKey: ["engagement-hub"] });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Daily Quiz, Streaks & Student Leaderboard
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Stay consistent with daily B.Tech quizzes, weekly challenges, and achievement badges.
        </p>
      </div>

      {data && !data.configured && <SupabaseSetupBanner />}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
            <Flame className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Current Study Streak</p>
            <p className="text-2xl font-bold">{data?.streak?.current_streak ?? 0} Days</p>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-400">
            <Target className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Weekly Goal Progress</p>
            <p className="text-2xl font-bold">
              {data?.streak?.weekly_completed_count ?? 0} / 5 Sessions
            </p>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-400">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Unlocked Badges</p>
            <p className="text-2xl font-bold">{data?.achievements.length ?? 0}</p>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Daily Quiz */}
        <Card className="p-6 space-y-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Sparkles className="h-5 w-5 text-blue-500" /> Today&apos;s Core B.Tech Quiz
            </h2>
            <Badge variant="violet">5 Questions</Badge>
          </div>

          <div className="space-y-4">
            {DAILY_QUESTIONS.map((item, qIdx) => (
              <div
                key={qIdx}
                className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800 space-y-2.5"
              >
                <p className="text-sm font-semibold">
                  {qIdx + 1}. {item.q}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {item.options.map((opt, optIdx) => {
                    const selected = answers[qIdx] === optIdx;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers((p) => ({ ...p, [qIdx]: optIdx }))}
                        className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                          selected
                            ? "border-blue-500 bg-blue-600/15 font-semibold text-blue-400"
                            : "border-slate-200 hover:border-blue-500/40 dark:border-slate-800"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button onClick={() => handleSubmitQuiz("daily_quiz")} disabled={submitting}>
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? "Submitting..." : "Submit Daily Quiz"}
            </Button>
            {submittedScore !== null && (
              <Badge variant="success">
                Your Score: {submittedScore}/{DAILY_QUESTIONS.length}
              </Badge>
            )}
          </div>
        </Card>

        {/* Leaderboard + Badges */}
        <div className="space-y-5">
          <Card className="p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Trophy className="h-4 w-4 text-amber-400" /> Student Leaderboard
            </h2>
            {(data?.leaderboard ?? []).length === 0 ? (
              <p className="py-4 text-xs text-slate-500">
                Leaderboard ranks active students by real StudyVerse Points.
              </p>
            ) : (
              data?.leaderboard.map((st, idx) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200/70 p-2.5 dark:border-slate-800"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-bold text-blue-500">#{idx + 1}</span>
                    <div>
                      <p className="text-xs font-semibold">{st.full_name}</p>
                      <p className="text-[11px] text-slate-500">
                        {st.branch?.short_name || st.college_name || "B.Tech"}
                      </p>
                    </div>
                  </div>
                  <Badge>{st.points} pts</Badge>
                </div>
              ))
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="text-base font-bold">Your Badges</h2>
            {(data?.achievements ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">
                Complete onboarding, daily quizzes, and 7-day streaks to unlock badges.
              </p>
            ) : (
              <div className="space-y-2">
                {data?.achievements.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3"
                  >
                    <p className="text-xs font-bold text-emerald-400">{b.badge_name}</p>
                    <p className="text-[11px] text-slate-400">{b.badge_description}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
