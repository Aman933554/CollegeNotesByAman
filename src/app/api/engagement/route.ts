import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext, requireApiAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { DEFAULT_ACADEMIC_CATALOG } from "@/lib/academic-catalog";
import { getLocalDb } from "@/lib/local-db";

export async function GET() {
  const ctx = await getCurrentUserContext();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const lbRows = db
      .prepare(
        "SELECT id, full_name, college_name, points, branch_id FROM profiles WHERE is_active = 1 ORDER BY points DESC LIMIT 15"
      )
      .all() as Array<Record<string, unknown>>;

    const leaderboard = lbRows.map((r) => ({
      ...r,
      branch: DEFAULT_ACADEMIC_CATALOG.branches.find((b) => b.id === r.branch_id) ?? null,
    }));

    const streak = ctx.userId
      ? db.prepare("SELECT * FROM user_streaks WHERE user_id = ?").get(ctx.userId)
      : null;
    const achievements = ctx.userId
      ? db
          .prepare("SELECT * FROM user_achievements WHERE user_id = ? ORDER BY awarded_at DESC")
          .all(ctx.userId)
      : [];
    const activity = ctx.userId
      ? db
          .prepare("SELECT * FROM user_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 15")
          .all(ctx.userId)
      : [];
    const quizAttempts = ctx.userId
      ? db
          .prepare("SELECT * FROM quiz_attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 10")
          .all(ctx.userId)
      : [];

    return NextResponse.json({
      configured: true,
      leaderboard,
      streak: streak ?? null,
      achievements,
      activity,
      quizAttempts,
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const [leaderboardRes, userSpecific] = await Promise.all([
    supabase
      .from("profiles")
      .select("id,full_name,college_name,points,branch:branches(code,short_name)")
      .eq("is_active", true)
      .order("points", { ascending: false })
      .limit(15),
    ctx.userId
      ? Promise.all([
          supabase
            .from("user_streaks")
            .select("*")
            .eq("user_id", ctx.userId)
            .maybeSingle(),
          supabase
            .from("user_achievements")
            .select("*")
            .eq("user_id", ctx.userId)
            .order("awarded_at", { ascending: false }),
          supabase
            .from("user_activity")
            .select("*")
            .eq("user_id", ctx.userId)
            .order("created_at", { ascending: false })
            .limit(15),
          supabase
            .from("quiz_attempts")
            .select("*")
            .eq("user_id", ctx.userId)
            .order("created_at", { ascending: false })
            .limit(10),
        ])
      : Promise.resolve([
          { data: null },
          { data: [] },
          { data: [] },
          { data: [] },
        ]),
  ]);

  return NextResponse.json({
    configured: true,
    leaderboard: leaderboardRes.data ?? [],
    streak: userSpecific[0].data ?? null,
    achievements: userSpecific[1].data ?? [],
    activity: userSpecific[2].data ?? [],
    quizAttempts: userSpecific[3].data ?? [],
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId || !auth.ctx?.profile) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const now = new Date().toISOString();

    if (body.action === "record_login") {
      return NextResponse.json({ ok: true });
    }

    if (body.action === "ping_streak") {
      const today = now.slice(0, 10);
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const existing = db
        .prepare("SELECT * FROM user_streaks WHERE user_id = ?")
        .get(auth.ctx.userId) as Record<string, unknown> | undefined;

      if (existing?.last_activity_date === today) {
        return NextResponse.json({ streak: existing, awarded: 0 });
      }

      const nextStreak =
        existing?.last_activity_date === yesterday ? Number(existing.current_streak || 0) + 1 : 1;
      const longest = Math.max(nextStreak, Number(existing?.longest_streak || 0));

      db.prepare(
        `INSERT INTO user_streaks (user_id, current_streak, longest_streak, last_activity_date, weekly_completed_count, updated_at)
         VALUES (?, ?, ?, ?, 1, ?)
         ON CONFLICT (user_id) DO UPDATE SET
           current_streak = excluded.current_streak,
           longest_streak = excluded.longest_streak,
           last_activity_date = excluded.last_activity_date,
           weekly_completed_count = user_streaks.weekly_completed_count + 1,
           updated_at = excluded.updated_at`
      ).run(auth.ctx.userId, nextStreak, longest, today, now);

      db.prepare("UPDATE profiles SET points = points + 5, last_active_at = ? WHERE id = ?").run(
        now,
        auth.ctx.userId
      );
      db.prepare(
        "INSERT INTO user_activity (id, user_id, activity_type, title, points_earned, created_at) VALUES (?, ?, 'login', ?, 5, ?)"
      ).run(
        randomUUID(),
        auth.ctx.userId,
        `Daily Learning Streak (${nextStreak} day${nextStreak > 1 ? "s" : ""})`,
        now
      );

      const updated = db.prepare("SELECT * FROM user_streaks WHERE user_id = ?").get(auth.ctx.userId);
      return NextResponse.json({ streak: updated, awarded: 5 });
    }

    if (body.action === "submit_quiz") {
      const challengeType =
        body.challenge_type === "weekly_challenge" ? "weekly_challenge" : "daily_quiz";
      const challengeKey = String(body.challenge_key || now.slice(0, 10));
      const score = Number(body.score || 0);
      const total = Math.max(1, Number(body.total_questions || 5));
      const pointsAwarded = score * 10 + (challengeType === "weekly_challenge" ? 20 : 5);

      const existing = db
        .prepare(
          "SELECT id FROM quiz_attempts WHERE user_id = ? AND challenge_type = ? AND challenge_key = ?"
        )
        .get(auth.ctx.userId, challengeType, challengeKey);

      if (existing) {
        return NextResponse.json(
          { error: "You already completed this challenge today/this week!" },
          { status: 409 }
        );
      }

      const id = randomUUID();
      db.prepare(
        `INSERT INTO quiz_attempts (id, user_id, challenge_type, challenge_key, subject_code, score, total_questions, points_awarded, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, auth.ctx.userId, challengeType, challengeKey, body.subject_code || "CSE", score, total, pointsAwarded, now);

      db.prepare("UPDATE profiles SET points = points + ? WHERE id = ?").run(
        pointsAwarded,
        auth.ctx.userId
      );
      db.prepare(
        "INSERT INTO user_activity (id, user_id, activity_type, title, points_earned, created_at) VALUES (?, ?, ?, ?, ?, ?)"
      ).run(
        randomUUID(),
        auth.ctx.userId,
        challengeType,
        `Completed ${challengeType === "weekly_challenge" ? "Weekly Challenge" : "Daily Quiz"} (${score}/${total})`,
        pointsAwarded,
        now
      );

      return NextResponse.json({ attempt: { id, score, total_questions: total }, pointsAwarded }, { status: 201 });
    }

    return NextResponse.json({ error: "Unsupported engagement action" }, { status: 400 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  if (body.action === "record_login") {
    const now = new Date().toISOString();
    await Promise.all([
      supabase
        .from("profiles")
        .update({
          last_login_at: now,
          last_active_at: now,
          email_verified: true,
        })
        .eq("id", auth.ctx.userId),
      supabase.from("user_activity").insert({
        user_id: auth.ctx.userId,
        activity_type: "login",
        title: "Signed in via email & password",
        points_earned: 0,
      }),
    ]);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "ping_streak") {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    const { data: existing } = await supabase
      .from("user_streaks")
      .select("*")
      .eq("user_id", auth.ctx.userId)
      .maybeSingle();

    if (existing?.last_activity_date === today) {
      return NextResponse.json({ streak: existing, awarded: 0 });
    }

    const nextStreak =
      existing?.last_activity_date === yesterday ? (existing.current_streak || 0) + 1 : 1;
    const longest = Math.max(nextStreak, existing?.longest_streak || 0);

    const { data: updated } = await supabase
      .from("user_streaks")
      .upsert(
        {
          user_id: auth.ctx.userId,
          current_streak: nextStreak,
          longest_streak: longest,
          last_activity_date: today,
          weekly_completed_count: (existing?.weekly_completed_count || 0) + 1,
        },
        { onConflict: "user_id" }
      )
      .select("*")
      .single();

    await Promise.all([
      supabase
        .from("profiles")
        .update({
          points: (auth.ctx.profile.points || 0) + 5,
          last_active_at: new Date().toISOString(),
        })
        .eq("id", auth.ctx.userId),
      supabase.from("user_activity").insert({
        user_id: auth.ctx.userId,
        activity_type: "login",
        title: `Daily Learning Streak (${nextStreak} day${nextStreak > 1 ? "s" : ""})`,
        points_earned: 5,
      }),
    ]);

    if (nextStreak >= 7) {
      await supabase.from("user_achievements").upsert(
        {
          user_id: auth.ctx.userId,
          badge_slug: "streak-7",
          badge_name: "7-Day Consistency Star",
          badge_description: "Maintained a 7-day daily study streak",
          icon: "Flame",
        },
        { onConflict: "user_id,badge_slug" }
      );
    }

    return NextResponse.json({ streak: updated, awarded: 5 });
  }

  if (body.action === "submit_quiz") {
    const challengeType =
      body.challenge_type === "weekly_challenge" ? "weekly_challenge" : "daily_quiz";
    const challengeKey = String(body.challenge_key || new Date().toISOString().slice(0, 10));
    const score = Number(body.score || 0);
    const total = Math.max(1, Number(body.total_questions || 5));
    const pointsAwarded = score * 10 + (challengeType === "weekly_challenge" ? 20 : 5);

    const { data: existing } = await supabase
      .from("quiz_attempts")
      .select("id")
      .eq("user_id", auth.ctx.userId)
      .eq("challenge_type", challengeType)
      .eq("challenge_key", challengeKey)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "You already completed this challenge today/this week!" },
        { status: 409 }
      );
    }

    const { data: attempt, error } = await supabase
      .from("quiz_attempts")
      .insert({
        user_id: auth.ctx.userId,
        challenge_type: challengeType,
        challenge_key: challengeKey,
        subject_code: body.subject_code || "CSE",
        score,
        total_questions: total,
        points_awarded: pointsAwarded,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await Promise.all([
      supabase
        .from("profiles")
        .update({ points: (auth.ctx.profile.points || 0) + pointsAwarded })
        .eq("id", auth.ctx.userId),
      supabase.from("user_activity").insert({
        user_id: auth.ctx.userId,
        activity_type: challengeType,
        title: `Completed ${challengeType === "weekly_challenge" ? "Weekly Challenge" : "Daily Quiz"} (${score}/${total})`,
        points_awarded: pointsAwarded,
      }),
    ]);

    return NextResponse.json({ attempt, pointsAwarded }, { status: 201 });
  }

  return NextResponse.json({ error: "Unsupported engagement action" }, { status: 400 });
}
