import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb } from "@/lib/local-db";

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ conversations: [] }, { status: 200 });
  }

  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get("conversationId");

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    if (conversationId) {
      const msgs = db
        .prepare("SELECT * FROM ai_messages WHERE conversation_id = ? ORDER BY created_at ASC")
        .all(conversationId) as Array<Record<string, unknown>>;
      return NextResponse.json({
        messages: msgs.map((m) => ({
          ...m,
          metadata: JSON.parse(String(m.metadata_json || "{}")),
        })),
      });
    }
    const convs = db
      .prepare("SELECT * FROM ai_conversations WHERE user_id = ? ORDER BY updated_at DESC LIMIT 20")
      .all(auth.ctx.userId) as Array<Record<string, unknown>>;
    return NextResponse.json({
      conversations: convs.map((c) => ({
        ...c,
        weak_topics: JSON.parse(String(c.weak_topics_json || "[]")),
      })),
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ conversations: [] });
  }

  if (conversationId) {
    const { data: messages } = await supabase
      .from("ai_messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });
    return NextResponse.json({ messages: messages ?? [] });
  }

  const { data: conversations } = await supabase
    .from("ai_conversations")
    .select("*")
    .eq("user_id", auth.ctx.userId)
    .order("updated_at", { ascending: false })
    .limit(20);

  return NextResponse.json({ conversations: conversations ?? [] });
}
