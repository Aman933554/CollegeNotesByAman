import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiAuth } from "@/lib/auth";
import { sendWelcomeEmail } from "@/lib/email";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb, hydrateLocalProfile } from "@/lib/local-db";

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId || !auth.ctx?.profile) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const interests: string[] = Array.isArray(body.interests)
    ? body.interests.map((x: unknown) => String(x).trim()).filter(Boolean)
    : [];

  const wasAlreadyOnboarded = Boolean(auth.ctx.profile.onboarding_completed);

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const now = new Date().toISOString();
    const nextPoints = (auth.ctx.profile.points || 0) + (wasAlreadyOnboarded ? 0 : 20);

    db.prepare(
      `UPDATE profiles SET
        full_name = ?, bio = ?, college_name = ?, university = ?, state = ?,
        branch_id = ?, academic_year_id = ?, semester_id = ?, onboarding_completed = 1,
        points = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      body.full_name || auth.ctx.profile.full_name,
      body.bio || null,
      body.college_name || null,
      body.university || "AKTU",
      body.state || null,
      body.branch_id || null,
      body.academic_year_id || null,
      body.semester_id || null,
      nextPoints,
      now,
      auth.ctx.userId
    );

    if (interests.length > 0) {
      db.prepare("DELETE FROM user_interests WHERE user_id = ?").run(auth.ctx.userId);
      const ins = db.prepare(
        "INSERT OR IGNORE INTO user_interests (user_id, interest, created_at) VALUES (?, ?, ?)"
      );
      for (const intItem of interests) {
        ins.run(auth.ctx.userId, intItem, now);
      }
    }

    if (!wasAlreadyOnboarded) {
      db.prepare(
        `INSERT OR IGNORE INTO user_achievements (id, user_id, badge_slug, badge_name, badge_description, icon, awarded_at)
         VALUES (?, ?, 'onboarded-scholar', 'Onboarded Scholar', 'Completed personalized STUDYVERSE onboarding', 'GraduationCap', ?)`
      ).run(randomUUID(), auth.ctx.userId, now);

      db.prepare(
        "INSERT INTO user_activity (id, user_id, activity_type, title, points_earned, created_at) VALUES (?, ?, 'onboarding', 'Completed 7-step personalized academic onboarding', 20, ?)"
      ).run(randomUUID(), auth.ctx.userId, now);
    }

    const row = db
      .prepare("SELECT * FROM profiles WHERE id = ?")
      .get(auth.ctx.userId) as Record<string, unknown>;
    return NextResponse.json({ profile: hydrateLocalProfile(row), interests });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const { data: updatedProfile, error } = await supabase
    .from("profiles")
    .update({
      full_name: body.full_name || auth.ctx.profile.full_name,
      bio: body.bio || null,
      college_name: body.college_name || null,
      university: body.university || "AKTU",
      state: body.state || null,
      branch_id: body.branch_id || null,
      academic_year_id: body.academic_year_id || null,
      semester_id: body.semester_id || null,
      onboarding_completed: true,
      points: (auth.ctx.profile.points || 0) + (wasAlreadyOnboarded ? 0 : 20),
    })
    .eq("id", auth.ctx.userId)
    .select("*, branch:branches(*), academic_year:academic_years(*), semester:semesters(*)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (interests.length > 0) {
    await supabase.from("user_interests").delete().eq("user_id", auth.ctx.userId);
    await supabase.from("user_interests").insert(
      interests.map((interest) => ({ user_id: auth.ctx!.userId!, interest }))
    );
  }

  if (!wasAlreadyOnboarded) {
    await Promise.all([
      supabase.from("user_achievements").upsert(
        {
          user_id: auth.ctx.userId,
          badge_slug: "onboarded-scholar",
          badge_name: "Onboarded Scholar",
          badge_description: "Completed personalized STUDYVERSE onboarding",
          icon: "GraduationCap",
        },
        { onConflict: "user_id,badge_slug" }
      ),
      supabase.from("user_activity").insert({
        user_id: auth.ctx.userId,
        activity_type: "onboarding",
        title: "Completed 7-step personalized academic onboarding",
        points_earned: 20,
      }),
    ]);

    if (auth.ctx.email) {
      await sendWelcomeEmail(
        auth.ctx.email,
        updatedProfile.full_name,
        updatedProfile.referral_code
      );
    }
  }

  return NextResponse.json({ profile: updatedProfile, interests });
}
