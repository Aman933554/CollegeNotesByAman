import { NextResponse } from "next/server";
import { CORE_CS_QUESTION_BANK, lookupAcademicContext, type RealQuizQuestion } from "@/lib/syllabus-knowledge";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

function buildUnitQuestionsFromDb(params: {
  subjectCode: string;
  subjectName: string;
  units: Array<{ unit_number: number; title: string; topics: string[] }>;
  allSubjects: Array<{ code: string; name: string }>;
}): RealQuizQuestion[] {
  const generated: RealQuizQuestion[] = [];
  const otherUnits = params.units;

  for (const unit of otherUnits) {
    const primaryTopic = unit.topics?.[0] || unit.title;
    const distractorTopics = otherUnits
      .filter((u) => u.unit_number !== unit.unit_number)
      .map((u) => u.topics?.[0] || u.title)
      .slice(0, 3);

    while (distractorTopics.length < 3) {
      distractorTopics.push(
        params.allSubjects[distractorTopics.length]?.name || `Module ${distractorTopics.length + 2}`
      );
    }

    const answerIdx = unit.unit_number % 4;
    const opts = [...distractorTopics];
    opts.splice(answerIdx, 0, primaryTopic);

    generated.push({
      id: `${params.subjectCode}-u${unit.unit_number}-topic`,
      subjectCode: params.subjectCode,
      topic: `Unit ${unit.unit_number}: ${unit.title}`,
      q: `In ${params.subjectCode} (${params.subjectName}), which topic is covered under Unit ${unit.unit_number}: "${unit.title}"?`,
      options: opts.slice(0, 4) as [string, string, string, string],
      answer: answerIdx,
      explanation: `Unit ${unit.unit_number} (${unit.title}) covers: ${(unit.topics ?? [unit.title]).join(", ")}.`,
    });
  }

  return generated;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") === "subject" ? "subject" : "daily";
  const subjectId = searchParams.get("subjectId");
  const today = new Date().toISOString().slice(0, 10);

  if (mode === "daily" || !subjectId) {
    // Deterministically rotate 5 real B.Tech questions per day so every day brings a fresh quiz
    const daySeed = today
      .split("-")
      .reduce((acc, n) => acc * 31 + Number(n), 0);
    const total = CORE_CS_QUESTION_BANK.length;
    const questions: RealQuizQuestion[] = [];
    for (let i = 0; i < Math.min(5, total); i++) {
      questions.push(CORE_CS_QUESTION_BANK[(daySeed + i * 3) % total]);
    }
    return NextResponse.json({
      mode: "daily",
      challengeKey: today,
      title: `Daily B.Tech Core Challenge (${today})`,
      subjectCode: "BTECH-DAILY",
      questions,
    });
  }

  const ctx = await lookupAcademicContext({ subjectId });
  if (!ctx.subject) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 });
  }

  // Prefer matching core CS questions for that subject code, then fill remaining slots from live DB units
  const codeUpper = ctx.subject.code.toUpperCase();
  const curated = CORE_CS_QUESTION_BANK.filter(
    (q) =>
      q.subjectCode === codeUpper ||
      (codeUpper.includes("503") && q.subjectCode === "BCS503") ||
      (codeUpper.includes("501") && q.subjectCode === "BCS501") ||
      (codeUpper.includes("401") && q.subjectCode === "BCS401") ||
      (codeUpper.includes("301") && q.subjectCode === "BCS301") ||
      (codeUpper.includes("AI") && q.subjectCode === "BAI501")
  );

  let allSubjects: Array<{ code: string; name: string }> = [];
  if (isSupabaseConfigured()) {
    const admin = createAdminClient();
    const dbClient = admin ?? (await createClient());
    if (dbClient) {
      const { data } = await dbClient.from("subjects").select("code, name").limit(20);
      allSubjects = data ?? [];
    }
  }

  const unitQuestions = buildUnitQuestionsFromDb({
    subjectCode: ctx.subject.code,
    subjectName: ctx.subject.name,
    units: ctx.units,
    allSubjects,
  });

  const combined = [...curated, ...unitQuestions].slice(0, 5);

  return NextResponse.json({
    mode: "subject",
    challengeKey: `${today}:${ctx.subject.code}`,
    title: `${ctx.subject.code} — ${ctx.subject.short_name || ctx.subject.name} Syllabus Quiz`,
    subjectCode: ctx.subject.code,
    questions: combined.length > 0 ? combined : CORE_CS_QUESTION_BANK.slice(0, 5),
  });
}
