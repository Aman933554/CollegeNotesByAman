import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") || "/dashboard";

  if (code) {
    const supabase = await createClient();
    const admin = createAdminClient();
    if (supabase) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error && data.user) {
        const provider = String(data.user.app_metadata?.provider || "email");
        const now = new Date().toISOString();
        const dbClient = admin ?? supabase;

        await Promise.all([
          dbClient
            .from("profiles")
            .update({
              auth_provider: provider,
              email_verified: Boolean(data.user.email_confirmed_at || provider === "google"),
              last_login_at: now,
              last_active_at: now,
            })
            .eq("id", data.user.id),
          dbClient.from("user_sessions").upsert({
            user_id: data.user.id,
            last_seen_at: now,
            current_page: next,
            updated_at: now,
          }),
          dbClient.from("user_activity").insert({
            user_id: data.user.id,
            activity_type: "login",
            title: `Signed in via ${provider}`,
            points_earned: 0,
          }),
        ]);

        return NextResponse.redirect(`${origin}${next}`);
      }
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
