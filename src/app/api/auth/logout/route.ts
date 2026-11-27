import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb, logLocalActivity } from "@/lib/local-db";
import { LOCAL_SESSION_COOKIE } from "@/lib/local-session";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  const ctx = await getCurrentUserContext();

  if (ctx.userId) {
    if (!isSupabaseConfigured()) {
      const db = getLocalDb();
      db.prepare("DELETE FROM user_sessions WHERE user_id = ?").run(ctx.userId);
      logLocalActivity(db, ctx.userId, "logout", "Signed out of STUDYVERSE", 0);
    } else {
      const supabase = await createClient();
      if (supabase) {
        await Promise.all([
          supabase.from("user_sessions").delete().eq("user_id", ctx.userId),
          supabase.from("user_activity").insert({
            user_id: ctx.userId,
            activity_type: "logout",
            title: "Signed out of STUDYVERSE",
            points_earned: 0,
          }),
        ]);
        await supabase.auth.signOut();
      }
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(LOCAL_SESSION_COOKIE);
  return response;
}
