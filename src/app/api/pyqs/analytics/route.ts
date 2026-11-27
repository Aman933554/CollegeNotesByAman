import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb } from "@/lib/local-db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const branchId = searchParams.get("branchId");
  const subjectId = searchParams.get("subjectId");

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    let sql = "SELECT topics_json FROM resources WHERE status = 'approved' AND resource_type = 'pyq'";
    const args: string[] = [];
    if (branchId) {
      sql += " AND branch_id = ?";
      args.push(branchId);
    }
    if (subjectId) {
      sql += " AND subject_id = ?";
      args.push(subjectId);
    }
    const rows = db.prepare(sql).all(...args) as Array<{ topics_json: string }>;
    const topicCounts = new Map<string, number>();
    for (const row of rows) {
      const topics = JSON.parse(row.topics_json || "[]") as string[];
      for (const t of topics) {
        const clean = t.trim();
        if (clean) topicCounts.set(clean, (topicCounts.get(clean) ?? 0) + 1);
      }
    }
    const sufficientData = rows.length >= 3 && topicCounts.size > 0;
    const topTopics = sufficientData
      ? Array.from(topicCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([topic, count]) => ({ topic, count }))
      : [];

    return NextResponse.json({
      sufficientData,
      totalPapers: rows.length,
      topTopics,
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ sufficientData: false, totalPapers: 0, topTopics: [] });
  }

  const { data: pyqCategory } = await supabase
    .from("resource_categories")
    .select("id")
    .eq("slug", "pyq")
    .single();

  if (!pyqCategory) {
    return NextResponse.json({ sufficientData: false, totalPapers: 0, topTopics: [] });
  }

  let query = supabase
    .from("resources")
    .select("id, topics, exam_year, subject:subjects(name,code)")
    .eq("status", "approved")
    .eq("category_id", pyqCategory.id);

  if (branchId) query = query.eq("branch_id", branchId);
  if (subjectId) query = query.eq("subject_id", subjectId);

  const { data: papers } = await query;
  const totalPapers = papers?.length ?? 0;

  const topicCounts = new Map<string, number>();
  for (const paper of papers ?? []) {
    for (const topic of paper.topics ?? []) {
      const normalized = topic.trim();
      if (normalized) {
        topicCounts.set(normalized, (topicCounts.get(normalized) ?? 0) + 1);
      }
    }
  }

  const sufficientData = totalPapers >= 3 && topicCounts.size > 0;

  const topTopics = sufficientData
    ? Array.from(topicCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([topic, count]) => ({ topic, count }))
    : [];

  return NextResponse.json({
    sufficientData,
    totalPapers,
    topTopics,
  });
}
