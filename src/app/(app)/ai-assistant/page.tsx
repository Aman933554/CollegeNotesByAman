"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Bot,
  Code2,
  FileQuestion,
  GraduationCap,
  ListChecks,
  Plus,
  Send,
  Sparkles,
  Target,
} from "lucide-react";
import { useAcademicCatalog } from "@/hooks/use-academic-catalog";
import { useAuthProfile } from "@/hooks/use-auth-profile";
import { useToast } from "@/components/providers/toast-provider";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { AIConversation, AIMessage } from "@/types/database";

const QUICK_PROMPTS = [
  {
    actionType: "explain_concept" as const,
    label: "Explain Concept",
    icon: BookOpen,
    prompt: "Explain the core concept and intuition of ",
  },
  {
    actionType: "short_notes" as const,
    label: "Short Notes",
    icon: ListChecks,
    prompt: "Create crisp exam-ready short revision notes for ",
  },
  {
    actionType: "generate_mcqs" as const,
    label: "MCQ Quiz",
    icon: Sparkles,
    prompt: "Generate 5 university-level MCQs with answers and explanations on ",
  },
  {
    actionType: "practice_questions" as const,
    label: "10-Mark Questions",
    icon: FileQuestion,
    prompt: "List the top important 10-mark university exam questions and key points for ",
  },
  {
    actionType: "explain_code" as const,
    label: "Explain Code",
    icon: Code2,
    prompt: "Explain this code step-by-step with time and space complexity:\n\n",
  },
  {
    actionType: "summarize_notes" as const,
    label: "Summarize Notes",
    icon: GraduationCap,
    prompt: "Summarize these study notes into key formulas, definitions, and takeaways:\n\n",
  },
];

function AIAssistantContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const initialMode = searchParams.get("mode") === "exam_prep" ? "exam_prep" : "assistant";
  const initialAction = searchParams.get("action") || "chat";
  const { toast } = useToast();
  const { data: catalog } = useAcademicCatalog();
  const { profile, authenticated } = useAuthProfile();

  const [mode, setMode] = useState<"assistant" | "exam_prep">(initialMode);
  const [actionType, setActionType] = useState<string>(initialAction);
  const [branchOverride, setBranchOverride] = useState("");
  const [semesterOverride, setSemesterOverride] = useState("");
  const branchId = branchOverride || profile?.branch_id || "";
  const semesterId = semesterOverride || profile?.semester_id || "";
  const setBranchId = setBranchOverride;
  const setSemesterId = setSemesterOverride;
  const [subjectId, setSubjectId] = useState("");
  const [weakTopicInput, setWeakTopicInput] = useState("");
  const [weakTopics, setWeakTopics] = useState<string[]>([]);

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<
    Array<{ id: string; role: "user" | "assistant"; content: string; demoMode?: boolean }>
  >([]);
  const [input, setInput] = useState(initialQuery);
  const [sending, setSending] = useState(false);

  const { data: health } = useQuery<{
    integrations: { geminiConfigured: boolean };
  }>({
    queryKey: ["health"],
    queryFn: () => fetch("/api/health").then((r) => r.json()),
  });

  const { data: convData, refetch: refetchConvs } = useQuery<{
    conversations: AIConversation[];
  }>({
    queryKey: ["ai-conversations"],
    queryFn: () => fetch("/api/ai/conversations").then((r) => r.json()),
    enabled: authenticated,
  });

  const filteredSubjects = useMemo(() => {
    return (catalog?.subjects ?? []).filter((s) => {
      if (branchId && s.branch_id !== branchId) return false;
      if (semesterId && s.semester_id !== semesterId) return false;
      return true;
    });
  }, [catalog?.subjects, branchId, semesterId]);

  const selectedBranch = catalog?.branches.find((b) => b.id === branchId);
  const selectedSemester = catalog?.semesters.find((s) => s.id === semesterId);
  const selectedSubject = filteredSubjects.find((s) => s.id === subjectId);

  const loadConversation = async (conv: AIConversation) => {
    setConversationId(conv.id);
    setMode(conv.mode);
    if (conv.branch_id) setBranchId(conv.branch_id);
    if (conv.semester_id) setSemesterId(conv.semester_id);
    if (conv.subject_id) setSubjectId(conv.subject_id);
    setWeakTopics(conv.weak_topics || []);

    const res = await fetch(`/api/ai/conversations?conversationId=${conv.id}`);
    if (res.ok) {
      const json: { messages: AIMessage[] } = await res.json();
      setMessages(
        (json.messages ?? []).map((m) => ({
          id: m.id,
          role: m.role === "user" ? "user" : "assistant",
          content: m.content,
          demoMode: Boolean(m.metadata?.demoMode),
        }))
      );
    }
  };

  const handleAddWeakTopic = () => {
    const t = weakTopicInput.trim();
    if (!t || weakTopics.includes(t)) return;
    setWeakTopics((prev) => [...prev, t]);
    setWeakTopicInput("");
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || sending) return;

    const userText = input.trim();
    const tempId = `u-${Date.now()}`;
    setMessages((prev) => [...prev, { id: tempId, role: "user", content: userText }]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId,
          message: userText,
          mode,
          actionType,
          branchId: branchId || null,
          semesterId: semesterId || null,
          subjectId: subjectId || null,
          branchName: selectedBranch?.name,
          semesterName: selectedSemester?.name,
          subjectName: selectedSubject?.name,
          subjectCode: selectedSubject?.code,
          weakTopics,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "AI request failed", description: json.error, variant: "error" });
        return;
      }

      if (json.conversationId) {
        setConversationId(json.conversationId);
        refetchConvs();
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: json.reply,
          demoMode: json.demoMode,
        },
      ]);
      setActionType("chat");
    } finally {
      setSending(false);
    }
  };

  const geminiLive = health?.integrations.geminiConfigured;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              AI Study & Exam Assistant
            </h1>
            <Badge variant={geminiLive ? "success" : "violet"}>
              {geminiLive ? "Gemini AI Connected" : "Live Syllabus Engine"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Select your semester and subject context to explain concepts, summarize notes, generate MCQs, or run Exam Prep Mode.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 p-1 dark:border-slate-800">
          <button
            onClick={() => setMode("assistant")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mode === "assistant"
                ? "bg-blue-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            Study Assistant
          </button>
          <button
            onClick={() => setMode("exam_prep")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mode === "exam_prep"
                ? "bg-violet-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            Exam Prep Mode
          </button>
        </div>
      </div>

      {geminiLive === false && (
        <div className="flex items-start gap-3 rounded-2xl border border-blue-500/35 bg-blue-500/10 p-3.5 text-xs text-blue-700 dark:text-blue-200">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />
          <div>
            <strong>Live Syllabus Engine Active:</strong> Grounded in your real AKTU subjects, 290 syllabus units, and verified STUDYVERSE PDFs. <em>(Optional: add <code>GEMINI_API_KEY</code> in server env for generative Gemini completions.)</em>
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-4">
        {/* Left Context & History Column */}
        <div className="space-y-4">
          <Card className="p-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Academic Context
            </p>
            <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">Branch (CSE / AI & ML)</option>
              {(catalog?.branches ?? []).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.short_name}
                </option>
              ))}
            </Select>
            <Select value={semesterId} onChange={(e) => setSemesterId(e.target.value)}>
              <option value="">Select Semester</option>
              {(catalog?.semesters ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">Select Subject</option>
              {filteredSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.short_name || s.name}
                </option>
              ))}
            </Select>

            {mode === "exam_prep" && (
              <div className="space-y-2 border-t border-slate-200/70 pt-3 dark:border-slate-800">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-violet-400">
                  <Target className="h-3.5 w-3.5" /> Weak Topics to Target
                </p>
                <div className="flex gap-1.5">
                  <Input
                    value={weakTopicInput}
                    onChange={(e) => setWeakTopicInput(e.target.value)}
                    placeholder="e.g. BCNF, Deadlocks"
                    className="h-8 text-xs"
                  />
                  <Button type="button" size="sm" onClick={handleAddWeakTopic}>
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
                {weakTopics.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {weakTopics.map((wt) => (
                      <button
                        key={wt}
                        onClick={() => setWeakTopics((p) => p.filter((x) => x !== wt))}
                        className="rounded-md bg-violet-500/15 px-2 py-0.5 text-[11px] text-violet-300"
                      >
                        {wt} ×
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>

          {authenticated && (
            <Card className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Recent Sessions
                </p>
                <button
                  onClick={() => {
                    setConversationId(null);
                    setMessages([]);
                  }}
                  className="text-xs text-blue-500 hover:underline"
                >
                  + New
                </button>
              </div>
              <div className="max-h-56 space-y-1.5 overflow-y-auto">
                {(convData?.conversations ?? []).map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => loadConversation(conv)}
                    className={`w-full rounded-xl p-2 text-left text-xs transition ${
                      conversationId === conv.id
                        ? "bg-blue-600/15 text-blue-400"
                        : "hover:bg-slate-100 dark:hover:bg-slate-800/70"
                    }`}
                  >
                    <p className="truncate font-medium">{conv.title}</p>
                  </button>
                ))}
                {(convData?.conversations ?? []).length === 0 && (
                  <p className="py-3 text-xs text-slate-500">No saved sessions yet.</p>
                )}
              </div>
            </Card>
          )}
        </div>

        {/* Right Chat Workspace */}
        <Card className="flex min-h-[560px] flex-col justify-between p-4 sm:p-5 lg:col-span-3">
          {/* Quick Actions */}
          <div className="mb-3 flex flex-wrap gap-2 border-b border-slate-200/70 pb-3 dark:border-slate-800">
            {QUICK_PROMPTS.map((qp) => {
              const Icon = qp.icon;
              return (
                <button
                  key={qp.actionType}
                  onClick={() => {
                    setActionType(qp.actionType);
                    setInput(
                      `${qp.prompt}${selectedSubject ? selectedSubject.name : "this topic"}`
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 px-2.5 py-1.5 text-xs font-medium hover:border-blue-500/50 hover:text-blue-500 dark:border-slate-800"
                >
                  <Icon className="h-3.5 w-3.5 text-blue-500" />
                  {qp.label}
                </button>
              );
            })}
          </div>

          {/* Messages Feed */}
          <div className="flex-1 space-y-4 overflow-y-auto py-3 pr-1 max-h-[420px]">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                  <Bot className="h-6 w-6" />
                </div>
                <h2 className="text-base font-semibold">
                  {mode === "exam_prep"
                    ? "AI Exam Preparation Mode Ready"
                    : "Ask STUDYVERSE AI Anything"}
                </h2>
                <p className="mt-1 max-w-md text-xs text-slate-500">
                  Pick your semester & subject on the left, or paste code / notes below to generate summaries, MCQs, or exam answers.
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white"
                        : "border border-slate-200/80 bg-slate-100/80 text-slate-900 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-100"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="text-xs text-blue-400 animate-pulse">
                STUDYVERSE AI is thinking...
              </div>
            )}
          </div>

          {/* Prompt Composer */}
          <form onSubmit={handleSend} className="mt-3 flex gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-800">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a doubt, paste notes to summarize, or request a 5-question MCQ quiz..."
              className="min-h-[54px] max-h-32 resize-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
            />
            <Button type="submit" disabled={sending || !input.trim()} className="h-auto px-5">
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default function AIAssistantPage() {
  return (
    <Suspense>
      <AIAssistantContent />
    </Suspense>
  );
}
