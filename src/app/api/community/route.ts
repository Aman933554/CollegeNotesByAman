import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { DEFAULT_ACADEMIC_CATALOG } from "@/lib/academic-catalog";
import { getLocalDb } from "@/lib/local-db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const groupId = searchParams.get("groupId");
  const subjectId = searchParams.get("subjectId");
  const postType = searchParams.get("postType");
  const q = searchParams.get("q")?.trim();

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const groups = db.prepare("SELECT * FROM community_groups ORDER BY created_at ASC").all();
    const conditions = ["1=1"];
    const args: string[] = [];
    if (groupId) {
      conditions.push("p.group_id = ?");
      args.push(groupId);
    }
    if (subjectId) {
      conditions.push("p.subject_id = ?");
      args.push(subjectId);
    }
    if (postType) {
      conditions.push("p.post_type = ?");
      args.push(postType);
    }
    if (q) {
      conditions.push("(LOWER(p.title) LIKE ? OR LOWER(p.content) LIKE ?)");
      const ql = `%${q.toLowerCase()}%`;
      args.push(ql, ql);
    }

    const rows = db
      .prepare(
        `SELECT p.*, u.full_name as u_name, u.avatar_url as u_avatar, u.role as u_role, u.points as u_points,
                g.slug as g_slug, g.name as g_name, g.group_type as g_type
         FROM community_posts p
         LEFT JOIN profiles u ON p.user_id = u.id
         LEFT JOIN community_groups g ON p.group_id = g.id
         WHERE ${conditions.join(" AND ")}
         ORDER BY p.created_at DESC LIMIT 40`
      )
      .all(...args) as Array<Record<string, unknown>>;

    return NextResponse.json({
      configured: true,
      groups,
      posts: rows.map((r) => ({
        ...r,
        author: {
          id: r.user_id,
          full_name: r.u_name || "Student",
          avatar_url: r.u_avatar || null,
          role: r.u_role || "student",
          points: r.u_points ?? 0,
        },
        group: r.group_id ? { id: r.group_id, slug: r.g_slug, name: r.g_name, group_type: r.g_type } : null,
        subject: r.subject_id
          ? DEFAULT_ACADEMIC_CATALOG.subjects.find((s) => s.id === r.subject_id) ?? null
          : null,
      })),
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const [groupsRes, postsRes] = await Promise.all([
    supabase.from("community_groups").select("*").order("created_at", { ascending: true }),
    (() => {
      let pq = supabase
        .from("community_posts")
        .select(
          `*,
          author:profiles!community_posts_user_id_fkey(id,full_name,avatar_url,role,points),
          group:community_groups(id,slug,name,group_type),
          subject:subjects(id,code,name),
          shared_resource:resources(id,title,resource_type)`
        )
        .order("created_at", { ascending: false })
        .limit(40);

      if (groupId) pq = pq.eq("group_id", groupId);
      if (subjectId) pq = pq.eq("subject_id", subjectId);
      if (postType) pq = pq.eq("post_type", postType);
      if (q) pq = pq.or(`title.ilike.%${q}%,content.ilike.%${q}%`);
      return pq;
    })(),
  ]);

  return NextResponse.json({
    configured: true,
    groups: groupsRes.data ?? [],
    posts: postsRes.data ?? [],
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error || !auth.ctx?.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const title = String(body.title || "").trim();
  const content = String(body.content || "").trim();

  if (title.length < 4 || content.length < 10) {
    return NextResponse.json(
      { error: "Title (4+ chars) and details (10+ chars) are required." },
      { status: 400 }
    );
  }

  const postType = ["question", "discussion", "resource_share"].includes(body.post_type)
    ? body.post_type
    : "question";

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const id = randomUUID();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO community_posts (id, user_id, group_id, subject_id, branch_id, semester_id, post_type, title, content, shared_resource_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      auth.ctx.userId,
      body.group_id || null,
      body.subject_id || null,
      body.branch_id || null,
      body.semester_id || null,
      postType,
      title,
      content,
      body.shared_resource_id || null,
      now,
      now
    );

    db.prepare("UPDATE profiles SET points = points + 10 WHERE id = ?").run(auth.ctx.userId);
    db.prepare(
      "INSERT INTO user_activity (id, user_id, activity_type, title, points_earned, created_at) VALUES (?, ?, 'community_post', ?, 10, ?)"
    ).run(randomUUID(), auth.ctx.userId, `Posted in Community: ${title.slice(0, 60)}`, now);

    return NextResponse.json({ post: { id, title, content } }, { status: 201 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const { data: post, error } = await supabase
    .from("community_posts")
    .insert({
      user_id: auth.ctx.userId,
      group_id: body.group_id || null,
      subject_id: body.subject_id || null,
      branch_id: body.branch_id || null,
      semester_id: body.semester_id || null,
      post_type: postType,
      title,
      content,
      shared_resource_id: body.shared_resource_id || null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await Promise.all([
    supabase
      .from("profiles")
      .update({ points: (auth.ctx.profile?.points || 0) + 10 })
      .eq("id", auth.ctx.userId),
    supabase.from("user_activity").insert({
      user_id: auth.ctx.userId,
      activity_type: "community_post",
      title: `Posted in Community: ${title.slice(0, 60)}`,
      points_earned: 10,
    }),
  ]);

  return NextResponse.json({ post }, { status: 201 });
}
