import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb } from "@/lib/local-db";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId || !auth.ctx?.profile) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const referrals = db
      .prepare(
        `SELECT r.*, p.full_name, p.college_name, p.created_at as u_created
         FROM referrals r LEFT JOIN profiles p ON r.referred_user_id = p.id
         WHERE r.referrer_id = ? ORDER BY r.created_at DESC`
      )
      .all(auth.ctx.userId) as Array<Record<string, unknown>>;

    const rewards = db
      .prepare("SELECT * FROM referral_rewards WHERE user_id = ? ORDER BY created_at DESC")
      .all(auth.ctx.userId);

    const leaderboard = db
      .prepare(
        `SELECT p.id, p.full_name, p.college_name, p.points, COUNT(r.id) as count
         FROM referrals r JOIN profiles p ON r.referrer_id = p.id
         GROUP BY p.id ORDER BY count DESC, p.points DESC LIMIT 15`
      )
      .all();

    return NextResponse.json({
      configured: true,
      referralCode: auth.ctx.profile.referral_code,
      points: auth.ctx.profile.points ?? 0,
      referrals: referrals.map((r) => ({
        ...r,
        referred_user: {
          id: r.referred_user_id,
          full_name: r.full_name,
          college_name: r.college_name,
          created_at: r.u_created,
        },
      })),
      rewards,
      leaderboard,
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const [referralsRes, rewardsRes, allReferralsRes] = await Promise.all([
    supabase
      .from("referrals")
      .select(
        "*, referred_user:profiles!referrals_referred_user_id_fkey(id,full_name,college_name,created_at)"
      )
      .eq("referrer_id", auth.ctx.userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("referral_rewards")
      .select("*")
      .eq("user_id", auth.ctx.userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("referrals")
      .select("referrer_id, points_awarded, referrer:profiles!referrals_referrer_id_fkey(id,full_name,college_name,points)"),
  ]);

  const counts = new Map<
    string,
    { id: string; full_name: string; college_name: string | null; count: number; points: number }
  >();
  for (const row of allReferralsRes.data ?? []) {
    const refProfile = Array.isArray(row.referrer) ? row.referrer[0] : row.referrer;
    if (!refProfile) continue;
    const prev = counts.get(refProfile.id) ?? {
      id: refProfile.id,
      full_name: refProfile.full_name,
      college_name: refProfile.college_name,
      count: 0,
      points: refProfile.points ?? 0,
    };
    prev.count += 1;
    counts.set(refProfile.id, prev);
  }

  const leaderboard = Array.from(counts.values())
    .sort((a, b) => b.count - a.count || b.points - a.points)
    .slice(0, 15);

  let referralCode = auth.ctx.profile.referral_code;
  if (!referralCode) {
    referralCode = `SV${auth.ctx.userId.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
    await supabase.from("profiles").update({ referral_code: referralCode }).eq("id", auth.ctx.userId);
  }

  return NextResponse.json({
    configured: true,
    referralCode,
    points: auth.ctx.profile.points ?? 0,
    referrals: referralsRes.data ?? [],
    rewards: rewardsRes.data ?? [],
    leaderboard,
  });
}
