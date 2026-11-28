"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, BookOpen, CheckCircle2, Flame, Sparkles, Target, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/providers/toast-provider";
import { useAuthProfile } from "@/hooks/use-auth-profile";
import { useAcademicCatalog } from "@/hooks/use-academic-catalog";
import { SupabaseSetupBanner } from "@/components/setup/supabase-setup-banner";
import { formatDate } from "@/lib/utils";
import type { UserAchievement, UserStreak } from "@/types/database";

interface QuizQuestion {
  id: string;
  q: string;
  options: [string, string, string, string];
  answer: number;
  explanation: string;
  topic: string;
  subjectCode: string;
}

export default function ChallengesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { authenticated } = useAuthProfile();
  const { data: catalog } = useAcademicCatalog();

  const [quizMode, setQuizMode] = useState<"daily" | "subject">("daily");
  const [subjectId, setSubjectId] = useState("");
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submittedScore, setSubmittedScore] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: quizData, isLoading: quizLoading } = useQuery<{
    mode: "daily" | "subject";
    challengeKey: string;
    title: string;
    subjectCode: string;
    questions: QuizQuestion[];
  }>({
    queryKey: ["real-quiz", quizMode, subjectId],
    queryFn: async () => {
      const p = new URLSearchParams({ mode: quizMode });
      if (quizMode === "subject" && subjectId) p.set("subjectId", subjectId);
      return fetch(`/api/quiz?${p.toString()}`).then((r) => r.json());
    },
  });

  const { data } = useQuery<{
    configured: boolean;
    streak: UserStreak | null;
    achievements: UserAchievement[];
    quizAttempts: Array<{
      id: string;
      challenge_type: string;
      subject_code: string;
      score: number;
      total_questions: number;
      points_awarded: number;
      created_at: string;
    }>;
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

  const questions = quizData?.questions ?? [];

  const handleSubmitQuiz = async () => {
    if (!authenticated) {
      toast({ title: "Sign in to submit quiz & earn points", variant: "info" });
      return;
    }
    if (questions.length === 0) return;

    const score = questions.reduce(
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
          challenge_type: quizMode === "subject" ? "weekly_challenge" : "daily_quiz",
          challenge_key: quizData?.challengeKey || new Date().toISOString().slice(0, 10),
          subject_code: quizData?.subjectCode || "BTECH-CORE",
          score,
          total_questions: questions.length,
        }),
      });
      const json = await res.json();
      setSubmittedScore(score);
      if (!res.ok) {
        toast({ title: "Quiz notice", description: json.error, variant: "info" });
        return;
      }
      toast({
        title: `Quiz Submitted: ${score}/${questions.length}`,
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
          Daily Quiz, Streaks &amp; Student Leaderboard
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Practice real syllabus-backed B.Tech quizzes by subject, build daily streaks, and climb the leaderboard.
        </p>
      </div>

      {data && !data.configured && <SupabaseSetupBanner />}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-4 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
            <Flame className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Current Study Streak</p>
            <p className="text-2xl font-bold">{data?.streak?.current_streak ?? 0} Days</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5">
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

        <Card className="flex items-center gap-4 p-5">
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
        {/* Quiz Arena */}
        <Card className="space-y-5 p-6 lg:col-span-2">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Sparkles className="h-5 w-5 text-blue-500" />
                {quizData?.title || "Today's Core B.Tech Quiz"}
              </h2>
              <p className="text-xs text-slate-500">
                Real syllabus questions from AKTU B.Tech CSE &amp; AI/ML subjects
              </p>
            </div>
            <Badge variant="violet">{questions.length} Questions</Badge>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex rounded-xl border border-slate-200 p-1 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setQuizMode("daily");
                  setAnswers({});
                  setSubmittedScore(null);
                }}
                className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  quizMode === "daily"
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Daily Challenge
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuizMode("subject");
                  if (!subjectId && catalog?.subjects?.[0]?.id) {
                    setSubjectId(catalog.subjects[0].id);
                  }
                  setAnswers({});
                  setSubmittedScore(null);
                }}
                className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  quizMode === "subject"
                    ? "bg-violet-600 text-white"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Subject Practice
              </button>
            </div>

            {quizMode === "subject" && (
              <Select
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setAnswers({});
                  setSubmittedScore(null);
                }}
              >
                <option value="">Choose a Subject...</option>
                {(catalog?.subjects ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.short_name || s.name}
                  </option>
                ))}
              </Select>
            )}
          </div>

          {quizLoading ? (
            <p className="py-6 text-center text-xs text-slate-500">Loading syllabus questions...</p>
          ) : (
            <div className="space-y-4">
              {questions.map((item, qIdx) => {
                const chosen = answers[qIdx];
                const showResult = submittedScore !== null;
                return (
                  <div
                    key={item.id}
                    className="space-y-2.5 rounded-xl border border-slate-200/80 p-4 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-blue-500">
                        {item.subjectCode} · {item.topic}
                      </span>
                    </div>
                    <p className="text-sm font-semibold">
                      {qIdx + 1}. {item.q}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {item.options.map((opt, optIdx) => {
                        const selected = chosen === optIdx;
                        const isCorrect = optIdx === item.answer;
                        let style =
                          "border-slate-200 hover:border-blue-500/40 dark:border-slate-800";
                        if (showResult && isCorrect) {
                          style = "border-emerald-500 bg-emerald-500/15 font-semibold text-emerald-400";
                        } else if (showResult && selected && !isCorrect) {
                          style = "border-rose-500 bg-rose-500/15 text-rose-400";
                        } else if (selected) {
                          style = "border-blue-500 bg-blue-600/15 font-semibold text-blue-400";
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setAnswers((p) => ({ ...p, [qIdx]: optIdx }))}
                            className={`rounded-xl border px-3 py-2 text-left text-xs transition ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {showResult && (
                      <p className="rounded-lg bg-slate-100/70 px-3 py-2 text-[11px] text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
                        <strong>Explanation:</strong> {item.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button onClick={handleSubmitQuiz} disabled={submitting || questions.length === 0}>
              <CheckCircle2 className="h-4 w-4" />
              {submitting
                ? "Submitting..."
                : quizMode === "subject"
                  ? "Submit Subject Quiz"
                  : "Submit Daily Quiz"}
            </Button>
            {submittedScore !== null && (
              <Badge variant="success">
                Your Score: {submittedScore}/{questions.length}
              </Badge>
            )}
          </div>
        </Card>

        {/* Leaderboard + Badges + Quiz History */}
        <div className="space-y-5">
          <Card className="space-y-3 p-5">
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

          <Card className="space-y-3 p-5">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <BookOpen className="h-4 w-4 text-blue-500" /> Recent Quiz Attempts
            </h2>
            {(data?.quizAttempts ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">
                Submit your first quiz to see real score history here.
              </p>
            ) : (
              <div className="space-y-2">
                {data?.quizAttempts.slice(0, 5).map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200/70 p-2.5 text-xs dark:border-slate-800"
                  >
                    <div>
                      <p className="font-semibold">{att.subject_code}</p>
                      <p className="text-[11px] text-slate-500">{formatDate(att.created_at)}</p>
                    </div>
                    <Badge variant="success">
                      {att.score}/{att.total_questions} (+{att.points_awarded} pts)
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-3 p-5">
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
