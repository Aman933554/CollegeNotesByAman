import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, BrainCircuit, Code2, FileQuestion, GraduationCap } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "B.Tech CSE & AI/ML Study Guides",
  description:
    "Public semester-wise B.Tech Computer Science and AI & ML study guides, AKTU exam preparation strategies, and core subject roadmaps.",
};

const GUIDES = [
  {
    slug: "dsa-mastery",
    badge: "Semester 3 · BCS301",
    icon: Code2,
    title: "Data Structures & Algorithms Exam & Coding Guide",
    summary:
      "Master Asymptotic Complexity, Linked Lists, AVL & B-Trees, Graph Traversals (BFS/DFS), Dijkstra, and Hashing with AKTU 10-mark derivation templates.",
    href: "/notes?q=Data%20Structures",
  },
  {
    slug: "dbms-normalization",
    badge: "Semester 5 · BCS501",
    icon: BookOpen,
    title: "DBMS, SQL & Normalization (1NF to BCNF) Playbook",
    summary:
      "Step-by-step functional dependency closures, lossless decomposition proofs, ACID transactions, Conflict Serializability, and 2PL locking.",
    href: "/notes?q=Database",
  },
  {
    slug: "aiml-roadmap",
    badge: "CSE (AI & ML) · Sem 5–7",
    icon: BrainCircuit,
    title: "Machine Learning, Deep Learning & Generative AI Track",
    summary:
      "Connect linear algebra & probability to Regression, SVM, Decision Trees, CNNs, Transformers, NLP, and MLOps pipelines.",
    href: "/syllabus",
  },
  {
    slug: "pyq-strategy",
    badge: "University Exam Prep",
    icon: FileQuestion,
    title: "How to Score 8.5+ SGPA Using PYQs & AI Exam Prep Mode",
    summary:
      "Combine 3-year End-Sem question pattern analysis with unit-wise short revision notes and daily active recall quizzes.",
    href: "/pyqs",
  },
];

export default function GuidesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Badge>Public Study Guides</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            B.Tech CSE & AI/ML Study Guides
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Free public roadmaps and semester exam preparation guides for engineering students.
          </p>
        </div>
        <Link href="/register">
          <Button>Create Free Account</Button>
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {GUIDES.map((g) => {
          const Icon = g.icon;
          return (
            <Card key={g.slug} className="flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between">
                  <Badge variant="violet">{g.badge}</Badge>
                  <Icon className="h-5 w-5 text-blue-500" />
                </div>
                <h2 className="mt-3 text-lg font-bold">{g.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {g.summary}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-3 dark:border-slate-800">
                <span className="flex items-center gap-1.5 text-xs text-slate-500">
                  <GraduationCap className="h-4 w-4" /> Open Access
                </span>
                <Link href={g.href} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-500 hover:underline">
                  Explore Resources <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
