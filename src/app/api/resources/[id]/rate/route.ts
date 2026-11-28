import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { requireApiAuth } from "@/lib/auth";
import { ratingSchema } from "@/lib/validations";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb } from "@/lib/local-db";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json(
      { error: "Please login or create an account to submit a rating.", requiresAuth: true },
      { status: 401 }
    );
  }

  const body = await request.json();
  const parsed = ratingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid rating payload" }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const now = new Date().toISOString();
    const ratingId = randomUUID();
    db.prepare(
      `INSERT INTO ratings (id, user_id, resource_id, rating, review, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (user_id, resource_id) DO UPDATE SET rating = excluded.rating, review = excluded.review, updated_at = excluded.updated_at`
    ).run(ratingId, auth.ctx.userId, id, parsed.data.rating, parsed.data.review || null, now, now);

    const stats = db
      .prepare("SELECT ROUND(AVG(rating), 2) as avg_r, COUNT(*) as cnt FROM ratings WHERE resource_id = ?")
      .get(id) as { avg_r: number; cnt: number };

    db.prepare("UPDATE resources SET avg_rating = ?, rating_count = ? WHERE id = ?").run(
      stats?.avg_r ?? parsed.data.rating,
      stats?.cnt ?? 1,
      id
    );

    return NextResponse.json({ rating: { id: ratingId, ...parsed.data } });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const { data, error } = await supabase
    .from("ratings")
    .upsert(
      {
        user_id: auth.ctx.userId,
        resource_id: id,
        rating: parsed.data.rating,
        review: parsed.data.review || null,
      },
      { onConflict: "user_id,resource_id" }
    )
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const adminClient = createAdminClient() ?? supabase;
  const { data: allRatings } = await adminClient
    .from("ratings")
    .select("rating")
    .eq("resource_id", id);

  const count = allRatings?.length ?? 1;
  const avg =
    count > 0
      ? Number(
          (
            (allRatings ?? []).reduce((sum, item) => sum + Number(item.rating || 0), 0) / count
          ).toFixed(2)
        )
      : parsed.data.rating;

  await adminClient
    .from("resources")
    .update({ avg_rating: avg, rating_count: count })
    .eq("id", id);

  return NextResponse.json({ rating: data, avg_rating: avg, rating_count: count });
}
