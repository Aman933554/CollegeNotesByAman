import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/auth";
import { aiChatSchema } from "@/lib/validations";
import { isGeminiConfigured, isSupabaseConfigured } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getLocalDb, logLocalActivity } from "@/lib/local-db";

function buildDemoModeReply(params: {
  message: string;
  actionType: string;
  subjectName?: string;
  subjectCode?: string;
  semesterName?: string;
  branchName?: string;
}): string {
  const subjectLabel = params.subjectName
    ? `${params.subjectName}${params.subjectCode ? ` (${params.subjectCode})` : ""}`
    : "B.Tech CSE / AI & ML";
  const semLabel = params.semesterName || "Your Semester";

  if (params.actionType === "generate_mcqs") {
    return `**[DEMO MODE — GEMINI_API_KEY not configured]**\n\nHere is a sample 3-question Exam Prep MCQ set for **${subjectLabel}** (${semLabel}):\n\n**Q1.** Which property best characterizes optimal substructure in algorithm/system design for **${subjectLabel}**?\n- A) Random sampling without memoization\n- B) Optimal solution contains optimal solutions to subproblems ✅\n- C) Exponential state explosion only\n- D) Single-pass greedy without constraints\n*Answer:* **B**\n\n**Q2.** When preparing university End-Sem answers for **${subjectLabel}**, which structure scores highest in 10-mark questions?\n- A) Definition + Diagram/Flow + Complexity/Proof + Worked Example ✅\n- B) Only a two-line summary\n- C) Unlabelled equations\n- D) Skipping edge cases\n*Answer:* **A**\n\n**Q3.** For revision on *${params.message.slice(0, 60)}*, what should be verified first?\n- A) Core definitions, recurrence/formulas, and boundary conditions ✅\n- B) Only historical dates\n- C) UI styling\n- D) None of the above\n*Answer:* **A**\n\n---\n*Connect \`GEMINI_API_KEY\` in \`.env.local\` to generate live subject-specific MCQs, adaptive quizzes, and real explanations.*`;
  }

  if (params.actionType === "short_notes" || params.actionType === "summarize_notes") {
    return `**[DEMO MODE — GEMINI_API_KEY not configured]**\n\n### Quick Revision Sheet: ${subjectLabel}\n**Context:** ${semLabel} · ${params.branchName || "B.Tech"}\n\n- **Core Concept:** Focuses on the foundational principles behind *${params.message.slice(0, 90)}*.\n- **Key Exam Points (7–10 Marks):**\n  1. Clear formal definition & motivation.\n  2. Step-by-step block diagram / state transition.\n  3. Time/Space complexity or mathematical derivation.\n  4. Real-world engineering trade-offs.\n- **Common Viva Question:** Explain why boundary cases and assumptions matter in ${subjectLabel}.\n\n---\n*This is a clearly marked Demo Mode preview because \`GEMINI_API_KEY\` is not set on the server.*`;
  }

  return `**[DEMO MODE — GEMINI_API_KEY not configured]**\n\nI received your study prompt for **${subjectLabel}** (${semLabel}):\n> "${params.message.slice(0, 140)}"\n\n### Structured Study Guidance\n1. **Break down the syllabus unit:** Identify definitions, theorems/algorithms, and numerical/code patterns.\n2. **PYQ Pattern Check:** University End-Sem papers heavily test derivations, dry-run traces, and comparative tables.\n3. **Active Recall:** After reading notes, solve 2 PYQs and 5 MCQs to spot weak topics.\n\n---\n*Note: Live AI responses require setting \`GEMINI_API_KEY\` in your server \`.env.local\` file. No API keys are ever exposed to the browser.*`;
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

  let replyText = "";
  let demoMode = false;

  if (!geminiLive) {
    demoMode = true;
    replyText = buildDemoModeReply({
      message: data.message,
      actionType: data.actionType,
      subjectName: data.subjectName,
      subjectCode: data.subjectCode,
      semesterName: data.semesterName,
      branchName: data.branchName,
    });
  } else {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const systemPrompt = [
      "You are STUDYVERSE AI, an expert B.Tech CSE and CSE (AI & ML) academic mentor.",
      data.branchName ? `Branch: ${data.branchName}.` : "",
      data.semesterName ? `Semester: ${data.semesterName}.` : "",
      data.subjectName
        ? `Subject: ${data.subjectName}${data.subjectCode ? ` (${data.subjectCode})` : ""}.`
        : "",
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
