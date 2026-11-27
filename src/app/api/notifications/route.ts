import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb } from "@/lib/local-db";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const notifications = db
      .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40")
      .all(auth.ctx.userId) as Array<Record<string, unknown>>;
    const announcements = db
      .prepare("SELECT * FROM announcements WHERE is_active = 1 ORDER BY created_at DESC LIMIT 10")
      .all();
    const formatted = notifications.map((n) => ({
      ...n,
      is_read: Boolean(n.is_read),
    }));
    return NextResponse.json({
      notifications: formatted,
      announcements,
      unreadCount: formatted.filter((n) => !n.is_read).length,
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const [notificationsRes, announcementsRes] = await Promise.all([
    supabase
      .from("notifications")
      .select("*")
      .eq("user_id", auth.ctx.userId)
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("announcements")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const notifications = notificationsRes.data ?? [];
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return NextResponse.json({
    notifications,
    announcements: announcementsRes.data ?? [],
    unreadCount,
  });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    if (body.markAllRead) {
      db.prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?").run(auth.ctx.userId);
    } else if (body.id) {
      db.prepare("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?").run(
        body.id,
        auth.ctx.userId
      );
    }
    return NextResponse.json({ ok: true });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  if (body.markAllRead) {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", auth.ctx.userId)
      .eq("is_read", false);
  } else if (body.id) {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", body.id)
      .eq("user_id", auth.ctx.userId);
  }

  return NextResponse.json({ ok: true });
}
