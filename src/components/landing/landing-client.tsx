"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Bot,
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  Code2,
  Download,
  FileQuestion,
  FlaskConical,
  GraduationCap,
  Layers,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Mail,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { StudyverseLogo } from "@/components/brand/logo";
import { useTheme } from "@/components/providers/theme-provider";
import { useAuthProfile } from "@/hooks/use-auth-profile";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/providers/toast-provider";
import {
  ACADEMIC_BRANCH_DESCRIPTORS,
  ACADEMIC_YEAR_MAP,
} from "@/lib/academic-catalog";
import type { CommunityPost, ResourceItem, Subject } from "@/types/database";
import { formatDate } from "@/lib/utils";

const FEATURES = [
  {
    icon: BookOpen,
    title: "Unit-Wise Notes Library",
    desc: "Cleanly organized handwritten & typed PDFs mapped to every semester, subject code, and unit.",
    href: "/notes",
  },
  {
    icon: FileQuestion,
    title: "PYQ Archive & Insights",
    desc: "Filter Mid-Sem and End-Sem papers by university, session, and exam year with instant PDF previews.",
    href: "/pyqs",
  },
  {
    icon: FlaskConical,
    title: "Assignments & Practicals",
    desc: "Lab manuals, completed practical files, viva Q&As, lab programs, and mini-project reports.",
    href: "/practicals",
  },
  {
    icon: Bot,
    title: "AI Study & Exam Prep",
    desc: "Generate short notes, 10-mark answers, MCQs, code explanations, and weak-topic revision plans.",
    href: "/ai-assistant",
  },
  {
    icon: Search,
    title: "Global Instant Search",
    desc: "Find any note, PYQ, subject code, or syllabus unit in milliseconds across all 8 semesters.",
    href: "/search",
  },
  {
    icon: ShieldCheck,
    title: "Installable PWA Experience",
    desc: "Install STUDYVERSE on Android, iOS, or desktop with offline PDF caching for exam nights.",
    href: "/syllabus",
  },
];

const FAQS = [
  {
    q: "Which branches and years does STUDYVERSE support?",
    a: "STUDYVERSE covers B.Tech CSE and B.Tech CSE (AI & ML) from 1st Year (Semester 1 & 2) through 4th Year (Semester 7 & 8), configurable from the Admin Dashboard.",
  },
  {
    q: "Can I install STUDYVERSE as a mobile app?",
    a: "Yes! STUDYVERSE is built as a mobile-first Progressive Web App (PWA). Add it to your Android or iOS home screen for bottom-tab navigation and offline PDF caching.",
  },
  {
    q: "How do students become Content Contributors?",
    a: "After creating a student account, you can submit a Contributor Application from your Profile page. Once approved by an Admin, you get access to Contributor Studio.",
  },
  {
    q: "How does the AI Study Assistant protect API keys?",
    a: "All Gemini AI requests execute securely on the server via Next.js API routes. API keys are never sent to the browser, and when unconfigured, a clearly labeled Demo Mode is shown.",
  },
];

export function LandingClient({
  configured,
  popularSubjects,
  latestPyqs,
  recentNotes,
  recentPosts = [],
  resourceCount = 0,
  studentCount = 0,
}: {
  configured: boolean;
  popularSubjects: Subject[];
  latestPyqs: ResourceItem[];
  recentNotes: ResourceItem[];
  recentPosts?: CommunityPost[];
  resourceCount?: number;
  studentCount?: number;
}) {
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const { profile, authenticated, isLoading: authLoading, signOut } = useAuthProfile();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [supportForm, setSupportForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [sendingSupport, setSendingSupport] = useState(false);
  const [supportSubmitted, setSupportSubmitted] = useState(false);

  const resolvedSupportName = supportForm.name || profile?.full_name || "";
  const resolvedSupportEmail = supportForm.email || profile?.email || "";

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingSupport(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: resolvedSupportName,
          email: resolvedSupportEmail,
          subject: supportForm.subject,
          message: supportForm.message,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Could not send message", description: json.error, variant: "error" });
        return;
      }
      toast({
        title: "Feedback submitted!",
        description: "Thank you — our team has received your feedback.",
        variant: "success",
      });
      setSupportSubmitted(true);
      setSupportForm({
        name: profile?.full_name || "",
        email: profile?.email || "",
        subject: "",
        message: "",
      });
    } finally {
      setSendingSupport(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Top Landing Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-[var(--bg-primary)]/80 backdrop-blur-xl dark:border-slate-800/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <StudyverseLogo href="/" />
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
            <a href="#features" className="hover:text-blue-500">Features</a>
            <a href="#branches" className="hover:text-blue-500">Branches</a>
            <a href="#years" className="hover:text-blue-500">Academic Years</a>
            <a href="#ai-assistant" className="hover:text-blue-500">AI Tutor</a>
            <a href="#faq" className="hover:text-blue-500">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            {authenticated && profile ? (
              <>
                <Link
                  href="/profile"
                  className="hidden items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300 sm:inline-flex"
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="max-w-[130px] truncate">{profile.full_name}</span>
                </Link>
                <Link href="/dashboard">
                  <Button size="sm">
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    Dashboard
                  </Button>
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={signOut}
                  aria-label="Logout"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </Button>
              </>
            ) : !authLoading ? (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm">Login</Button>
                </Link>
                <Link href="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            ) : null}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-grid relative overflow-hidden border-b border-slate-200/60 py-16 dark:border-slate-800/70 sm:py-24">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-10 h-80 w-80 rounded-full bg-violet-600/20 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge className="px-3.5 py-1.5 text-xs shadow-sm shadow-blue-500/10">
                <Sparkles className="h-3.5 w-3.5 text-blue-500" />
                Your Entire B.Tech Journey, One Platform.
              </Badge>
              <span className="creator-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <span>
                  Created by <span className="gradient-text font-bold">Aman Sharma</span>
                </span>
              </span>
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Free{" "}
              <span className="gradient-text">AKTU Notes</span>{" "}
              to Ace Your B.Tech Journey.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
              AKTU Notes hub built for B.Tech CSE and CSE (AI &amp; ML) students from 1st Year to 4th Year.
              Access verified unit-wise Gateway Classes PDFs, previous year question papers, lab manuals,
              assignments, syllabus explorer, and an AI Exam Preparation Assistant.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {authenticated && profile ? (
                <Link href="/dashboard">
                  <Button size="lg">
                    Open My Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ) : (
                <Link href="/register">
                  <Button size="lg">
                    Create Free Account
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              )}
              <Link href="/notes">
                <Button size="lg" variant="outline">
                  Explore Notes
                </Button>
              </Link>
              {!configured && (
                <Link href="/setup">
                  <Button size="lg" variant="secondary">
                    Backend Setup Guide
                  </Button>
                </Link>
              )}
            </div>
            {(resourceCount > 0 || studentCount > 0) && (
              <p className="text-xs font-medium text-blue-400">
                {resourceCount} verified study resources
                {studentCount > 0 ? ` · ${studentCount} registered students` : ""} across CSE &amp; AI/ML
              </p>
            )}

            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Semesters 1–8 Covered
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-blue-500" /> Installable Mobile PWA
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-violet-500" /> AI Exam Prep Mode
              </span>
            </div>
          </motion.div>

          {/* Educational Platform Visual Illustration */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="relative"
          >
            <div className="glass-card relative overflow-hidden rounded-3xl p-6 shadow-2xl">
              <div className="mb-4 flex items-center justify-between border-b border-slate-200/70 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-rose-500" />
                  <span className="h-3 w-3 rounded-full bg-amber-400" />
                  <span className="h-3 w-3 rounded-full bg-emerald-500" />
                </div>
                <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 font-mono text-[11px] text-blue-400">
                  STUDYVERSE OS · v1.0
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-600/15 to-transparent p-4">
                  <Code2 className="mb-2 h-6 w-6 text-blue-400" />
                  <p className="text-sm font-semibold">B.Tech CSE</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    DSA · OS · DBMS · DAA · CN · Compiler Design
                  </p>
                </div>
                <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-600/15 to-transparent p-4">
                  <BrainCircuit className="mb-2 h-6 w-6 text-violet-400" />
                  <p className="text-sm font-semibold">CSE (AI & ML)</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Machine Learning · Deep Learning · NLP · GenAI
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-slate-200/80 bg-slate-100/70 p-4 dark:border-slate-800 dark:bg-slate-900/80">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bot className="h-5 w-5 text-blue-400" />
                    <span className="text-xs font-semibold">AI Exam Preparation Mode</span>
                  </div>
                  <Badge variant="violet">Live Context</Badge>
                </div>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                  &ldquo;Generate 5 high-yield End-Sem MCQs & 10-mark short notes for BCS501 Normalization.&rdquo;
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 1. Features Overview */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-10 text-center">
          <Badge variant="violet">Built Like a Modern EdTech Platform</Badge>
          <h2 className="mt-3 text-3xl font-bold tracking-tight">
            One Workspace for Notes, PYQs, Labs & AI Prep
          </h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <Link key={f.title} href={f.href}>
                <Card className="h-full p-6 hover:border-blue-500/40">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/20 to-violet-600/20 text-blue-500">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{f.desc}</p>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 2. CSE & AI & ML Branches */}
      <section id="branches" className="border-y border-slate-200/70 bg-slate-100/50 py-16 dark:border-slate-800/70 dark:bg-slate-900/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge>Two Dedicated Engineering Tracks</Badge>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">
                Structured by Branch & University Curriculum
              </h2>
            </div>
            <Link href="/syllabus">
              <Button variant="outline" size="sm">
                Explore Full Syllabus <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {ACADEMIC_BRANCH_DESCRIPTORS.map((branch, idx) => {
              const branchUuid =
                branch.code === "CSE"
                  ? "00000000-0000-4000-8000-000000000101"
                  : "00000000-0000-4000-8000-000000000102";
              return (
                <Card key={branch.code} className="p-6">
                  <div className="flex items-center justify-between">
                    <Badge variant={idx === 0 ? "default" : "violet"}>{branch.code}</Badge>
                    <span className="text-xs text-slate-500">8 Semesters · 4 Years</span>
                  </div>
                  <h3 className="mt-3 text-xl font-bold">{branch.name}</h3>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {branch.highlights.map((item) => {
                      const searchTerm = item.split("&")[0].trim();
                      return (
                        <Link
                          key={item}
                          href={`/syllabus?branch=${branch.code}&q=${encodeURIComponent(searchTerm)}`}
                          className="rounded-lg border border-slate-200 bg-white/70 px-2.5 py-1 text-xs font-medium transition hover:border-blue-500/60 hover:text-blue-500 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:text-blue-400"
                        >
                          {item}
                        </Link>
                      );
                    })}
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <Link href={`/syllabus?branch=${branch.code}`}>
                      <Button size="sm" variant="secondary">
                        Browse {branch.shortName} Syllabus
                      </Button>
                    </Link>
                    <Link href={`/notes?branchId=${branchUuid}`}>
                      <Button size="sm" variant="outline">
                        {branch.shortName} Notes
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Explore Academic Years */}
      <section id="years" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-10 text-center">
          <Badge>Year 1 to Year 4</Badge>
          <h2 className="mt-3 text-3xl font-bold tracking-tight">
            Explore All Four Academic Years
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ACADEMIC_YEAR_MAP.map((y) => (
            <Card key={y.year} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-extrabold gradient-text">{y.label}</span>
                  <GraduationCap className="h-5 w-5 text-blue-500" />
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {y.semesters.map((semNum) => (
                    <Link
                      key={semNum}
                      href={`/syllabus?semester=${semNum}`}
                      className="rounded-md bg-violet-500/10 px-2 py-0.5 text-xs font-semibold text-violet-400 hover:bg-violet-500/20"
                    >
                      Semester {semNum}
                    </Link>
                  ))}
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {y.focus}
                </p>
              </div>
              <Link href={`/syllabus?year=${y.year}`} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-500 hover:underline">
                View {y.label} Subjects <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Card>
          ))}
        </div>
      </section>

      {/* 4, 5, 6. Popular Subjects, Latest PYQs & Recently Uploaded Notes */}
      <section className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6">
        {/* Popular Subjects */}
        <div>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-2xl font-bold">Popular Subjects</h2>
            <Link href="/syllabus" className="text-xs font-semibold text-blue-500 hover:underline">
              Explore all subjects →
            </Link>
          </div>
          {popularSubjects.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {popularSubjects.map((s) => (
                <Link key={s.id} href={`/syllabus?subjectId=${s.id}`}>
                  <Card className="p-4 hover:border-blue-500/40">
                    <div className="flex items-center justify-between">
                      <Badge>{s.code}</Badge>
                      <span className="text-xs text-slate-500">{s.credits} Credits</span>
                    </div>
                    <h3 className="mt-2.5 font-semibold">{s.name}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                      {s.description}
                    </p>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <Card className="p-6 text-sm text-slate-500">
              Subjects load dynamically from your PostgreSQL database once Supabase migrations are applied.
            </Card>
          )}
        </div>

        {/* Latest PYQs + Recent Notes */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <FileQuestion className="h-5 w-5 text-violet-500" /> Latest PYQ Papers
              </h3>
              <Link href="/pyqs" className="text-xs font-semibold text-blue-500 hover:underline">
                Browse PYQs →
              </Link>
            </div>
            {latestPyqs.length > 0 ? (
              <div className="space-y-2.5">
                {latestPyqs.map((pyq) => (
                  <Link
                    key={pyq.id}
                    href={`/pyqs?q=${encodeURIComponent(pyq.title)}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200/70 p-3 hover:border-blue-500/40 dark:border-slate-800"
                  >
                    <div>
                      <p className="text-sm font-semibold">{pyq.title}</p>
                      <p className="text-xs text-slate-500">
                        {pyq.subject?.code} · {pyq.exam_year || "University Exam"}
                      </p>
                    </div>
                    <Badge variant="violet">{pyq.download_count} dl</Badge>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-slate-800">
                No PYQ papers uploaded yet. Admins & approved Contributors can publish PYQs directly.
              </p>
            )}
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <BookOpen className="h-5 w-5 text-blue-500" /> Recently Uploaded Notes
              </h3>
              <Link href="/notes" className="text-xs font-semibold text-blue-500 hover:underline">
                Browse Notes →
              </Link>
            </div>
            {recentNotes.length > 0 ? (
              <div className="space-y-2.5">
                {recentNotes.map((note) => (
                  <Link
                    key={note.id}
                    href={`/notes?q=${encodeURIComponent(note.title)}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200/70 p-3 hover:border-blue-500/40 dark:border-slate-800"
                  >
                    <div>
                      <p className="text-sm font-semibold">{note.title}</p>
                      <p className="text-xs text-slate-500">
                        {note.subject?.code} · {formatDate(note.created_at)}
                      </p>
                    </div>
                    <span className="flex items-center gap-1 text-xs text-slate-500">
                      <Download className="h-3.5 w-3.5" /> {note.download_count}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-slate-800">
                No notes uploaded yet. Sign in as Admin or Contributor to upload your first unit PDF.
              </p>
            )}
          </Card>
        </div>
      </section>

      {/* 7. AI Study Assistant Introduction */}
      <section id="ai-assistant" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <Card className="overflow-hidden border-blue-500/30 bg-gradient-to-br from-blue-950/60 via-slate-900 to-violet-950/60 p-8 text-white sm:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div className="space-y-4">
              <Badge variant="violet">AI Exam Preparation Mode</Badge>
              <h2 className="text-3xl font-bold tracking-tight">
                Your 24/7 B.Tech AI Study & Exam Mentor
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Select your semester and subject to get context-aware explanations, concise
                short notes, important 10-mark university questions, interactive MCQ tests,
                code walkthroughs, and weak-topic identification.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link href="/ai-assistant">
                  <Button size="lg">
                    Launch AI Assistant <Zap className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { icon: ListChecks, label: "Generate Unit Short Notes" },
                { icon: Sparkles, label: "MCQ Practice Quizzes" },
                { icon: Code2, label: "Explain C / Python / Java Code" },
                { icon: Layers, label: "Weak-Topic Revision Plans" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur"
                  >
                    <Icon className="mb-2 h-5 w-5 text-blue-400" />
                    <p className="text-sm font-semibold">{item.label}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      </section>

      {/* 8. Student Community & Peer Growth */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="violet">Peer Learning & Growth</Badge>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">
              Student Community, Daily Quizzes & Referrals
            </h2>
          </div>
          <div className="flex gap-2">
            <Link href="/community">
              <Button size="sm" variant="outline">
                <Users className="h-4 w-4" /> Open Community
              </Button>
            </Link>
            <Link href="/challenges">
              <Button size="sm">
                <Trophy className="h-4 w-4" /> Daily Quiz
              </Button>
            </Link>
          </div>
        </div>

        {recentPosts.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-3">
            {recentPosts.map((post) => (
              <Link key={post.id} href="/community">
                <Card className="p-6 hover:border-blue-500/40">
                  <Badge>{post.post_type.replace("_", " ")}</Badge>
                  <h3 className="mt-3 font-semibold">{post.title}</h3>
                  <p className="mt-3 text-xs text-slate-500">
                    {post.comments_count} answers · {post.likes_count} likes
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            <Card className="p-6">
              <Users className="mb-3 h-6 w-6 text-blue-500" />
              <h3 className="font-semibold">Branch & Subject Q&A</h3>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Ask semester doubts, share solutions, and discuss exam strategies inside CSE and AI & ML groups.
              </p>
            </Card>
            <Card className="p-6">
              <Trophy className="mb-3 h-6 w-6 text-amber-400" />
              <h3 className="font-semibold">Streaks & Daily Quizzes</h3>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Maintain your daily study streak, solve 5-question core B.Tech quizzes, and earn achievement badges.
              </p>
            </Card>
            <Card className="p-6">
              <Sparkles className="mb-3 h-6 w-6 text-violet-500" />
              <h3 className="font-semibold">Invite Friends & Earn Points</h3>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Share your personal referral link via WhatsApp or Telegram to earn verified StudyVerse Points.
              </p>
            </Card>
          </div>
        )}
      </section>

      {/* 9. FAQ & Support */}
      <section id="faq" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <Badge>Frequently Asked Questions</Badge>
            <h2 className="mt-2 mb-6 text-3xl font-bold tracking-tight">Got Questions?</h2>
            <div className="space-y-3">
              {FAQS.map((item, idx) => (
                <Card key={item.q} className="overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="flex w-full items-center justify-between p-4 text-left text-sm font-semibold"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${
                        openFaq === idx ? "rotate-180 text-blue-500" : ""
                      }`}
                    />
                  </button>
                  {openFaq === idx && (
                    <div className="border-t border-slate-200/70 px-4 py-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
                      {item.a}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </div>

          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <Mail className="h-5 w-5 text-blue-500" />
              <h3 className="text-lg font-bold">Contact Support &amp; Feedback</h3>
            </div>
            {supportSubmitted ? (
              <div className="space-y-4 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-5 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
                <div>
                  <p className="text-sm font-bold text-emerald-600 dark:text-emerald-300">
                    Thank you! Your feedback has been sent.
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    We appreciate your message and our team will review it shortly.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setSupportSubmitted(false)}
                >
                  Send Another Feedback
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSupportSubmit} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    required
                    minLength={2}
                    value={resolvedSupportName}
                    onChange={(e) => setSupportForm({ ...supportForm, name: e.target.value })}
                    placeholder="Your Name"
                  />
                  <Input
                    required
                    type="email"
                    value={resolvedSupportEmail}
                    onChange={(e) => setSupportForm({ ...supportForm, email: e.target.value })}
                    placeholder="Email Address"
                  />
                </div>
                <Input
                  required
                  minLength={2}
                  value={supportForm.subject}
                  onChange={(e) => setSupportForm({ ...supportForm, subject: e.target.value })}
                  placeholder="Subject (e.g. DAA Notes, Suggestion, Issue)"
                />
                <Textarea
                  required
                  minLength={2}
                  value={supportForm.message}
                  onChange={(e) => setSupportForm({ ...supportForm, message: e.target.value })}
                  placeholder="Share feedback, report an issue, or request a subject..."
                />
                <Button type="submit" disabled={sendingSupport} className="w-full">
                  {sendingSupport ? "Sending..." : "Send Message"}
                </Button>
              </form>
            )}
          </Card>
        </div>
      </section>

      {/* 10. Footer */}
      <footer className="relative overflow-hidden border-t border-slate-200/80 bg-slate-50/80 pt-14 pb-10 dark:border-slate-800/80 dark:bg-[#050914]">
        {/* Top gradient hairline & ambient glows */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-500/60 to-transparent" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-blue-600/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 h-64 w-64 rounded-full bg-violet-600/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl space-y-10 px-4 sm:px-6">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
            {/* Brand & Creator Card */}
            <div className="space-y-4 lg:col-span-1">
              <StudyverseLogo href="/" />
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Your Entire B.Tech Journey, One Platform. Built for AKTU CSE &amp; AI/ML students with verified notes, PYQs, syllabus &amp; AI prep.
              </p>
              <div className="creator-pill inline-flex items-center gap-2.5 rounded-2xl px-3.5 py-2 text-xs">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-[11px] font-bold text-white shadow-sm">
                  AS
                </div>
                <div className="leading-tight">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Crafted &amp; Engineered by
                  </p>
                  <p className="gradient-text text-xs font-extrabold">Aman Sharma</p>
                </div>
              </div>
            </div>

            {/* Academics Links */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Academics
              </h4>
              <ul className="space-y-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                <li><Link href="/notes" className="transition hover:text-blue-500">Notes Library</Link></li>
                <li><Link href="/pyqs" className="transition hover:text-blue-500">PYQ Papers</Link></li>
                <li><Link href="/assignments" className="transition hover:text-blue-500">Assignments</Link></li>
                <li><Link href="/practicals" className="transition hover:text-blue-500">Practicals &amp; Labs</Link></li>
                <li><Link href="/syllabus" className="transition hover:text-blue-500">Syllabus Explorer</Link></li>
              </ul>
            </div>

            {/* AI & Community Links */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                AI &amp; Community
              </h4>
              <ul className="space-y-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                <li><Link href="/ai-assistant" className="transition hover:text-blue-500">AI Study Assistant</Link></li>
                <li><Link href="/community" className="transition hover:text-blue-500">Community Q&amp;A</Link></li>
                <li><Link href="/challenges" className="transition hover:text-blue-500">Daily Quiz &amp; Streaks</Link></li>
                <li><Link href="/guides" className="transition hover:text-blue-500">Study Guides</Link></li>
                <li><Link href="/setup" className="transition hover:text-blue-500">Setup Guide</Link></li>
              </ul>
            </div>

            {/* Quick Access & Legal */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Quick Access
              </h4>
              <ul className="space-y-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                <li><Link href="/dashboard" className="transition hover:text-blue-500">Student Dashboard</Link></li>
                <li><Link href="/bookmarks" className="transition hover:text-blue-500">Saved Bookmarks</Link></li>
                <li><Link href="/downloads" className="transition hover:text-blue-500">Download History</Link></li>
                <li><Link href="/privacy" className="transition hover:text-blue-500">Privacy Policy</Link></li>
                <li><Link href="/terms" className="transition hover:text-blue-500">Terms of Service</Link></li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-200/70 pt-6 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400 sm:flex-row">
            <p>© {new Date().getFullYear()} AKTU Notes · B.Tech Learning Ecosystem</p>
            <div className="creator-pill inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-medium">
              <span>Created with</span>
              <span className="text-rose-500 animate-pulse">♥</span>
              <span>by</span>
              <span className="gradient-text font-bold">Aman Sharma</span>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/privacy" className="transition hover:text-blue-500">Privacy</Link>
              <Link href="/terms" className="transition hover:text-blue-500">Terms</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
