import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext, requireApiAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb } from "@/lib/local-db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ postId: string }> }
) {
  const { postId } = await context.params;
  const ctx = await getCurrentUserContext();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const post = db
      .prepare(
        `SELECT p.*, u.full_name as u_name, u.role as u_role, u.points as u_points
         FROM community_posts p LEFT JOIN profiles u ON p.user_id = u.id
         WHERE p.id = ?`
      )
      .get(postId) as Record<string, unknown> | undefined;

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const comments = db
      .prepare(
        `SELECT c.*, u.full_name as u_name, u.role as u_role, u.points as u_points
         FROM community_comments c LEFT JOIN profiles u ON c.user_id = u.id
         WHERE c.post_id = ? ORDER BY c.created_at ASC`
      )
      .all(postId) as Array<Record<string, unknown>>;

    const userLikes = ctx.userId
      ? db
          .prepare("SELECT post_id, comment_id FROM community_likes WHERE user_id = ?")
          .all(ctx.userId)
      : [];

    return NextResponse.json({
      post: {
        ...post,
        author: {
          id: post.user_id,
          full_name: post.u_name || "Student",
          role: post.u_role || "student",
          points: post.u_points ?? 0,
        },
      },
      comments: comments.map((c) => ({
        ...c,
        author: {
          id: c.user_id,
          full_name: c.u_name || "Student",
          role: c.u_role || "student",
          points: c.u_points ?? 0,
        },
      })),
      userLikes,
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const [postRes, commentsRes, userLikesRes] = await Promise.all([
    supabase
      .from("community_posts")
      .select(
        `*,
        author:profiles!community_posts_user_id_fkey(id,full_name,avatar_url,role,points),
        group:community_groups(id,slug,name),
        subject:subjects(id,code,name)`
      )
      .eq("id", postId)
      .single(),
    supabase
      .from("community_comments")
      .select(
        "*, author:profiles!community_comments_user_id_fkey(id,full_name,avatar_url,role,points)"
      )
      .eq("post_id", postId)
      .order("created_at", { ascending: true }),
    ctx.userId
      ? supabase
          .from("community_likes")
          .select("post_id, comment_id")
          .eq("user_id", ctx.userId)
      : Promise.resolve({ data: [] }),
  ]);

  if (postRes.error || !postRes.data) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  return NextResponse.json({
    post: postRes.data,
    comments: commentsRes.data ?? [],
    userLikes: userLikesRes.data ?? [],
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ postId: string }> }
) {
  const { postId } = await context.params;
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const now = new Date().toISOString();

    if (body.action === "toggle_like") {
      if (body.commentId) {
        const existing = db
          .prepare("SELECT id FROM community_likes WHERE user_id = ? AND comment_id = ?")
          .get(auth.ctx.userId, body.commentId) as { id: string } | undefined;
        if (existing) {
          db.prepare("DELETE FROM community_likes WHERE id = ?").run(existing.id);
          db.prepare("UPDATE community_comments SET likes_count = MAX(0, likes_count - 1) WHERE id = ?").run(
            body.commentId
          );
          return NextResponse.json({ liked: false });
        }
        db.prepare(
          "INSERT INTO community_likes (id, user_id, comment_id, created_at) VALUES (?, ?, ?, ?)"
        ).run(randomUUID(), auth.ctx.userId, body.commentId, now);
        db.prepare("UPDATE community_comments SET likes_count = likes_count + 1 WHERE id = ?").run(
          body.commentId
        );
        return NextResponse.json({ liked: true });
      }

      const existing = db
        .prepare("SELECT id FROM community_likes WHERE user_id = ? AND post_id = ?")
        .get(auth.ctx.userId, postId) as { id: string } | undefined;
      if (existing) {
        db.prepare("DELETE FROM community_likes WHERE id = ?").run(existing.id);
        db.prepare("UPDATE community_posts SET likes_count = MAX(0, likes_count - 1) WHERE id = ?").run(
          postId
        );
        return NextResponse.json({ liked: false });
      }
      db.prepare(
        "INSERT INTO community_likes (id, user_id, post_id, created_at) VALUES (?, ?, ?, ?)"
      ).run(randomUUID(), auth.ctx.userId, postId, now);
      db.prepare("UPDATE community_posts SET likes_count = likes_count + 1 WHERE id = ?").run(postId);
      return NextResponse.json({ liked: true });
    }

    if (body.action === "report") {
      db.prepare(
        "INSERT INTO reports (id, user_id, post_id, comment_id, reason, details, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'open', ?)"
      ).run(
        randomUUID(),
        auth.ctx.userId,
        postId,
        body.commentId || null,
        body.reason || "Inappropriate community content",
        body.details || null,
        now
      );
      return NextResponse.json({ reported: true }, { status: 201 });
    }

    const content = String(body.content || "").trim();
    if (content.length < 3) {
      return NextResponse.json({ error: "Answer/comment cannot be empty" }, { status: 400 });
    }

    const cid = randomUUID();
    db.prepare(
      "INSERT INTO community_comments (id, post_id, user_id, content, created_at) VALUES (?, ?, ?, ?, ?)"
    ).run(cid, postId, auth.ctx.userId, content, now);
    db.prepare("UPDATE community_posts SET comments_count = comments_count + 1 WHERE id = ?").run(
      postId
    );
    db.prepare("UPDATE profiles SET points = points + 5 WHERE id = ?").run(auth.ctx.userId);
    db.prepare(
      "INSERT INTO user_activity (id, user_id, activity_type, title, points_earned, created_at) VALUES (?, ?, 'community_comment', 'Answered a student question in Community', 5, ?)"
    ).run(randomUUID(), auth.ctx.userId, now);

    return NextResponse.json({ comment: { id: cid, content } }, { status: 201 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  if (body.action === "toggle_like") {
    const targetCommentId = body.commentId || null;
    if (targetCommentId) {
      const { data: existing } = await supabase
        .from("community_likes")
        .select("id")
        .eq("user_id", auth.ctx.userId)
        .eq("comment_id", targetCommentId)
        .maybeSingle();

      if (existing) {
        await supabase.from("community_likes").delete().eq("id", existing.id);
        return NextResponse.json({ liked: false });
      }
      await supabase
        .from("community_likes")
        .insert({ user_id: auth.ctx.userId, comment_id: targetCommentId });
      return NextResponse.json({ liked: true });
    }

    const { data: existing } = await supabase
      .from("community_likes")
      .select("id")
      .eq("user_id", auth.ctx.userId)
      .eq("post_id", postId)
      .maybeSingle();

    if (existing) {
      await supabase.from("community_likes").delete().eq("id", existing.id);
      return NextResponse.json({ liked: false });
    }
    await supabase
      .from("community_likes")
      .insert({ user_id: auth.ctx.userId, post_id: postId });
    return NextResponse.json({ liked: true });
  }

  if (body.action === "report") {
    const { error } = await supabase.from("reports").insert({
      user_id: auth.ctx.userId,
      post_id: postId,
      comment_id: body.commentId || null,
      reason: body.reason || "Inappropriate community content",
      details: body.details || null,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ reported: true }, { status: 201 });
  }

  const content = String(body.content || "").trim();
  if (content.length < 3) {
    return NextResponse.json({ error: "Answer/comment cannot be empty" }, { status: 400 });
  }

  const { data: comment, error } = await supabase
    .from("community_comments")
    .insert({
      post_id: postId,
      user_id: auth.ctx.userId,
      content,
    })
    .select(
      "*, author:profiles!community_comments_user_id_fkey(id,full_name,avatar_url,role,points)"
    )
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await Promise.all([
    supabase
      .from("profiles")
      .update({ points: (auth.ctx.profile?.points || 0) + 5 })
      .eq("id", auth.ctx.userId),
    supabase.from("user_activity").insert({
      user_id: auth.ctx.userId,
      activity_type: "community_comment",
      title: "Answered a student question in Community",
      points_earned: 5,
    }),
  ]);

  return NextResponse.json({ comment }, { status: 201 });
}
