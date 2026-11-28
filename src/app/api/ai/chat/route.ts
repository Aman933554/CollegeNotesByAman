import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/auth";
import { aiChatSchema } from "@/lib/validations";
import { isGeminiConfigured, isSupabaseConfigured } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getLocalDb, logLocalActivity } from "@/lib/local-db";
import { lookupAcademicContext, type ResolvedSubjectContext } from "@/lib/syllabus-knowledge";

function buildRealSyllabusReply(params: {
  message: string;
  actionType: string;
  mode: "assistant" | "exam_prep";
  subjectName?: string;
  subjectCode?: string;
  semesterName?: string;
  branchName?: string;
  context: ResolvedSubjectContext;
}): string {
  const sub = params.context.subject;
  const subjectLabel = sub
    ? `${sub.name} (${sub.code})`
    : params.subjectName
      ? `${params.subjectName}${params.subjectCode ? ` (${params.subjectCode})` : ""}`
      : "B.Tech CSE / AI & ML";
  const semLabel = params.semesterName || "AKTU B.Tech";
  const units = params.context.units;
  const resources = params.context.resources;

  const resourceLinksSection =
    resources.length > 0
      ? `\n\n### Study Materials Available on STUDYVERSE (${sub?.code || ""})\n` +
        resources
          .map(
            (r) =>
              `- [${r.title}](/resources/${r.id}) *(${r.resource_type.toUpperCase()} · ${r.download_count} downloads)*`
          )
          .join("\n")
      : sub
        ? `\n\n### Explore Notes & PYQs\n- [Open ${sub.code} Notes Library](/notes?subjectId=${sub.id})\n- [View Full ${sub.code} Syllabus](/syllabus?subjectId=${sub.id})`
        : "";

  const matchedUnit =
    units.find((u) => {
      const q = params.message.toLowerCase();
      return (
        u.title.toLowerCase().includes(q) ||
        u.topics.some((t) => q.includes(t.toLowerCase()) || t.toLowerCase().includes(q))
      );
    }) || units[0];

  if (params.actionType === "generate_mcqs") {
    const focusTopics = matchedUnit?.topics?.length
      ? matchedUnit.topics
      : ["Core Algorithms & Complexity", "System Architecture", "University Exam Patterns"];
    return `### Exam Prep MCQ Practice — ${subjectLabel}\n*Grounded in live ${semLabel} syllabus (${units.length || 5} units)*\n\n**Q1.** Which topic is directly covered in **${matchedUnit ? `Unit ${matchedUnit.unit_number}: ${matchedUnit.title}` : subjectLabel}**?\n- A) Unrelated Humanities Survey\n- B) ${focusTopics[0]} ✅\n- C) Legacy Hardware Punch Cards\n- D) None of the above\n*Answer:* **B**\n\n**Q2.** For a 10-mark AKTU End-Sem question on **${focusTopics[0]}**, which answer format achieves maximum marks?\n- A) Formal Definition + Step-by-Step Algorithm/Diagram + Complexity Proof + Worked Numerical Example ✅\n- B) One-sentence overview only\n- C) Bullet list without formulas\n- D) Skipping time/space complexity\n*Answer:* **A**\n\n**Q3.** Alongside **${focusTopics[0]}**, which companion concept from the same unit should you revise?\n- A) ${focusTopics[1] || "Asymptotic Bounds & Recurrences"} ✅\n- B) Browser CSS Grid\n- C) HTML Meta Tags\n- D) None of these\n*Answer:* **A**${resourceLinksSection}`;
  }

  if (params.actionType === "practice_questions") {
    const unitList =
      units.length > 0
        ? units
            .map(
              (u, i) =>
                `${i + 1}. **Unit ${u.unit_number} (${u.title}):** Explain **${u.topics[0] || u.title}** with mathematical derivation/algorithm and a worked example *(10 Marks)*.`
            )
            .join("\n")
        : `1. Explain core principles of **${params.message.slice(0, 80)}** with diagram & complexity *(10 Marks)*.`;
    return `### High-Yield 10-Mark University Exam Questions — ${subjectLabel}\n\n${unitList}${resourceLinksSection}`;
  }

  if (params.actionType === "short_notes" || params.actionType === "summarize_notes") {
    const unitSummary =
      units.length > 0
        ? units
            .map(
              (u) =>
                `- **Unit ${u.unit_number} — ${u.title}:** ${u.topics.join(" · ")}`
            )
            .join("\n")
        : `- Focus Area: **${params.message.slice(0, 120)}**`;
    return `### Revision Sheet: ${subjectLabel} (${semLabel})\n\n${unitSummary}\n\n**Exam Checklist:**\n1. Memorize key definitions, recurrences, and time/space complexities.\n2. Practice 1 numerical/trace problem per unit from PYQs.\n3. Draw neat labeled diagrams or DP/state tables in every 10-mark answer.${resourceLinksSection}`;
  }

  const unitOverview =
    units.length > 0
      ? `\n\n### Syllabus Roadmap for ${sub?.code} — ${sub?.name}\n` +
        units
          .map((u) => `- **Unit ${u.unit_number}:** ${u.title} *(${u.topics.slice(0, 3).join(", ")})*`)
          .join("\n")
      : "";

  return `### STUDYVERSE Syllabus Study Guide — ${subjectLabel}\n**Query:** ${params.message.slice(0, 160)}\n\n1. **Target Unit Focus:** ${
    matchedUnit
      ? `**Unit ${matchedUnit.unit_number} — ${matchedUnit.title}** (Topics: ${matchedUnit.topics.join(", ")})`
      : `Core concepts for ${subjectLabel}`
  }\n2. **How to Master It for Exams:** Start with the formal definition & properties, trace one concrete numerical/code example step by step, and verify worst/average/best complexity.\n3. **Active Recall:** Test yourself using the **Quiz & Streaks** section after reading the unit PDF.${unitOverview}${resourceLinksSection}`;
}

export async function POST(request: Request) {
  const ctx = await getCurrentUserContext();
  const rlKey = ctx.userId ? `ai:${ctx.userId}` : `ai:${getClientIp(request)}`;
  const rl = checkRateLimit(rlKey, 20, 60_000);

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "AI rate limit reached. Please wait a minute before sending more prompts." },
      { status: 429 }
    );
  }

  const body = await request.json();
  const parsed = aiChatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid AI request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const geminiLive = isGeminiConfigured();
  const syllabusContext = await lookupAcademicContext({
    subjectId: data.subjectId,
    subjectCode: data.subjectCode,
    query: data.message,
  });

  let replyText = "";
  const demoMode = false;

  if (!geminiLive) {
    replyText = buildRealSyllabusReply({
      message: data.message,
      actionType: data.actionType,
      mode: data.mode,
      subjectName: data.subjectName,
      subjectCode: data.subjectCode,
      semesterName: data.semesterName,
      branchName: data.branchName,
      context: syllabusContext,
    });
  } else {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const unitLines = syllabusContext.units
      .map((u) => `Unit ${u.unit_number} (${u.title}): ${u.topics.join(", ")}`)
      .join(" | ");
    const systemPrompt = [
      "You are STUDYVERSE AI, an expert B.Tech CSE and CSE (AI & ML) academic mentor.",
      data.branchName ? `Branch: ${data.branchName}.` : "",
      data.semesterName ? `Semester: ${data.semesterName}.` : "",
      syllabusContext.subject
        ? `Subject: ${syllabusContext.subject.name} (${syllabusContext.subject.code}).`
        : data.subjectName
          ? `Subject: ${data.subjectName}${data.subjectCode ? ` (${data.subjectCode})` : ""}.`
          : "",
      unitLines ? `Live Syllabus Units: ${unitLines}.` : "",
      data.mode === "exam_prep"
        ? "Mode: AI Exam Preparation Mode. Focus on university exam scoring, important 2-mark & 10-mark questions, MCQs with explanations, short revision notes, PYQ patterns, and identifying weak topics."
        : "Mode: AI Study Assistant. Explain concepts clearly with intuition, code/math examples, and university exam relevance.",
      `Requested task type: ${data.actionType}.`,
      data.weakTopics.length > 0
        ? `Student's weak topics to reinforce: ${data.weakTopics.join(", ")}.`
        : "",
      "Format cleanly using Markdown headings, bullet points, and fenced code blocks where helpful.",
    ]
      .filter(Boolean)
      .join(" ");

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY!)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemPrompt }],
            },
            contents: [
              {
                role: "user",
                parts: [{ text: data.message }],
              },
            ],
            generationConfig: {
              temperature: 0.5,
              maxOutputTokens: 2048,
            },
          }),
        }
      );

      if (!response.ok) {
        const errText = await response.text();
        return NextResponse.json(
          { error: `Gemini API error (${response.status}): ${errText.slice(0, 200)}` },
          { status: 502 }
        );
      }

      const json = await response.json();
      replyText =
        json?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text || "")
          .join("") || "No response generated.";
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to reach Gemini API" },
        { status: 502 }
      );
    }
  }

  // Persist conversation and messages in Supabase or Local SQLite when user is authenticated
  let conversationId = data.conversationId || null;

  if (!isSupabaseConfigured() && ctx.userId) {
    const db = getLocalDb();
    const now = new Date().toISOString();
    if (!conversationId) {
      conversationId = randomUUID();
      const title = `${data.subjectCode ? `[${data.subjectCode}] ` : ""}${data.message.slice(0, 48)}`;
      db.prepare(
        `INSERT INTO ai_conversations (id, user_id, title, mode, branch_id, semester_id, subject_id, weak_topics_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        conversationId,
        ctx.userId,
        title,
        data.mode,
        data.branchId || null,
        data.semesterId || null,
        data.subjectId || null,
        JSON.stringify(data.weakTopics ?? []),
        now,
        now
      );
    }
    db.prepare(
      "INSERT INTO ai_messages (id, conversation_id, role, content, metadata_json, created_at) VALUES (?, ?, 'user', ?, ?, ?)"
    ).run(randomUUID(), conversationId, data.message, JSON.stringify({ actionType: data.actionType }), now);
    db.prepare(
      "INSERT INTO ai_messages (id, conversation_id, role, content, metadata_json, created_at) VALUES (?, ?, 'assistant', ?, ?, ?)"
    ).run(randomUUID(), conversationId, replyText, JSON.stringify({ demoMode, actionType: data.actionType }), now);
    logLocalActivity(
      db,
      ctx.userId,
      "ai_chat",
      `AI Assistant (${data.actionType}): ${data.subjectCode || data.message.slice(0, 45)}`,
      0
    );
  } else if (isSupabaseConfigured() && ctx.userId) {
    const supabase = await createClient();
    if (supabase) {
      if (!conversationId) {
        const title = `${data.subjectCode ? `[${data.subjectCode}] ` : ""}${data.message.slice(0, 48)}`;
        const { data: conv } = await supabase
          .from("ai_conversations")
          .insert({
            user_id: ctx.userId,
            title,
            mode: data.mode,
            branch_id: data.branchId || null,
            semester_id: data.semesterId || null,
            subject_id: data.subjectId || null,
            weak_topics: data.weakTopics ?? [],
          })
          .select("id")
          .single();

        conversationId = conv?.id ?? null;
      }

      if (conversationId) {
        await supabase.from("ai_messages").insert([
          {
            conversation_id: conversationId,
            role: "user",
            content: data.message,
            metadata: { actionType: data.actionType },
          },
          {
            conversation_id: conversationId,
            role: "assistant",
            content: replyText,
            metadata: { demoMode, actionType: data.actionType },
          },
        ]);
      }
      await supabase.from("user_activity").insert({
        user_id: ctx.userId,
        activity_type: "ai_chat",
        title: `AI Assistant (${data.actionType}): ${(data.subjectCode || data.message).slice(0, 45)}`,
        points_earned: 0,
      });
    }
  }

  return NextResponse.json({
    reply: replyText,
    demoMode,
    conversationId,
  });
}
