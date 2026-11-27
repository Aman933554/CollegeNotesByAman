"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { BookOpen, Bot, CheckCircle2, Sparkles, Trophy, Users } from "lucide-react";
import { StudyverseLogo } from "@/components/brand/logo";
import { BackButton } from "@/components/ui/back-button";

export function AuthSplitShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] lg:grid lg:grid-cols-12">
      {/* Left Split Visual Showcase */}
      <div className="relative hidden overflow-hidden border-r border-slate-800/80 bg-gradient-to-br from-[#060A17] via-[#0F1B3D] to-[#1E1042] p-10 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-violet-600/25 blur-3xl" />

        <div className="relative z-10">
          <StudyverseLogo href="/" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative z-10 space-y-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300">
            <Sparkles className="h-3.5 w-3.5" />
            B.Tech CSE & CSE (AI & ML) Ecosystem
          </div>
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight">
            Your Entire B.Tech Journey,{" "}
            <span className="bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
              One Platform.
            </span>
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Access unit-wise notes, previous year papers, practical files, daily quizzes,
            peer community Q&A, and AI Exam Preparation Mode.
          </p>

          <div className="grid gap-3 pt-2">
            {[
              { icon: BookOpen, label: "Semester 1–8 Notes, PYQs & Lab Manuals" },
              { icon: Bot, label: "AI Exam Prep Mode & Daily Revision Quizzes" },
              { icon: Users, label: "Branch & Subject Student Communities" },
              { icon: Trophy, label: "Streaks, Badges & Referral Rewards" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs backdrop-blur"
                >
                  <Icon className="h-4 w-4 shrink-0 text-blue-400" />
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>
        </motion.div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Installable Mobile PWA
          </span>
          <div className="flex gap-4">
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
          </div>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-lg space-y-5">
          <div className="flex items-center justify-between">
            <BackButton fallbackHref="/" />
            <div className="lg:hidden">
              <StudyverseLogo href="/" compact />
            </div>
          </div>
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
