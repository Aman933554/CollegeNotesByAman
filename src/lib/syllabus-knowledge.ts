import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { DEFAULT_ACADEMIC_CATALOG } from "@/lib/academic-catalog";
import { getLocalDb } from "@/lib/local-db";

export interface RealQuizQuestion {
  id: string;
  q: string;
  options: [string, string, string, string];
  answer: number;
  explanation: string;
  topic: string;
  subjectCode: string;
}

export const CORE_CS_QUESTION_BANK: RealQuizQuestion[] = [
  // DAA / Algorithms (BCS503)
  {
    id: "daa-1",
    subjectCode: "BCS503",
    topic: "Master Theorem",
    q: "For recurrence T(n) = 2T(n/2) + n, what is the tight asymptotic bound using Master Theorem?",
    options: ["Theta(n)", "Theta(n log n)", "Theta(n^2)", "Theta(log n)"],
    answer: 1,
    explanation: "Here a=2, b=2 so n^(log_b a) = n^1. Since f(n) = Theta(n), Master Theorem Case 2 gives Theta(n log n).",
  },
  {
    id: "daa-2",
    subjectCode: "BCS503",
    topic: "Strassen Matrix Multiplication",
    q: "How many recursive submatrix multiplications does Strassen's algorithm perform per step?",
    options: ["8", "7", "6", "4"],
    answer: 1,
    explanation: "Strassen reduces 8 multiplications to 7, yielding T(n) = 7T(n/2) + O(n^2) = O(n^2.807).",
  },
  {
    id: "daa-3",
    subjectCode: "BCS503",
    topic: "Dynamic Programming",
    q: "What is the time complexity of Matrix Chain Multiplication (MCM) for n matrices using Dynamic Programming?",
    options: ["O(n^2)", "O(n log n)", "O(n^3)", "O(2^n)"],
    answer: 2,
    explanation: "DP fills an n x n table and tries k splits from i to j-1 for each cell, taking O(n^3) time.",
  },
  {
    id: "daa-4",
    subjectCode: "BCS503",
    topic: "String Matching",
    q: "What is the guaranteed worst-case time complexity of Knuth-Morris-Pratt (KMP) string matching?",
    options: ["O(n * m)", "O(n + m)", "O(m^2)", "O(n log m)"],
    answer: 1,
    explanation: "KMP builds the LPS prefix table in O(m) and scans text in O(n) without backtracking, totaling O(n + m).",
  },
  {
    id: "daa-5",
    subjectCode: "BCS503",
    topic: "NP-Completeness",
    q: "Which theorem first proved that Boolean Satisfiability (SAT) is NP-Complete?",
    options: ["Rice's Theorem", "Cook-Levin Theorem", "Master Theorem", "Bayes' Theorem"],
    answer: 1,
    explanation: "Cook's Theorem (1971) showed every problem in NP reduces in polynomial time to SAT.",
  },
  // Data Structures (BCS301 / DSA)
  {
    id: "ds-1",
    subjectCode: "BCS301",
    topic: "Trees",
    q: "What is the worst-case time complexity of searching and inserting into an AVL Tree with n nodes?",
    options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
    answer: 1,
    explanation: "AVL trees maintain height balance (|bf| <= 1), bounding height at O(log n).",
  },
  {
    id: "ds-2",
    subjectCode: "BCS301",
    topic: "Hashing & Heaps",
    q: "Which data structure is primarily used to implement a Priority Queue with O(log n) insert and extract-min?",
    options: ["Stack", "Binary Heap", "Circular Queue", "Singly Linked List"],
    answer: 1,
    explanation: "A Binary Heap supports O(log n) insertion and extract-min/max with O(1) peek.",
  },
  {
    id: "ds-3",
    subjectCode: "BCS301",
    topic: "Graph Traversals",
    q: "Which traversal algorithm uses a Queue and guarantees shortest paths in unweighted graphs?",
    options: ["Depth-First Search (DFS)", "Breadth-First Search (BFS)", "Inorder Traversal", "Postorder Traversal"],
    answer: 1,
    explanation: "BFS explores vertices level by level using a FIFO queue, finding shortest unweighted paths.",
  },
  // DBMS (BCS501)
  {
    id: "dbms-1",
    subjectCode: "BCS501",
    topic: "Normalization",
    q: "Which normal form specifically eliminates transitive functional dependencies of non-prime attributes?",
    options: ["1NF", "2NF", "3NF", "UNF"],
    answer: 2,
    explanation: "Third Normal Form (3NF) removes transitive dependencies where A -> B and B -> C for non-key attributes.",
  },
  {
    id: "dbms-2",
    subjectCode: "BCS501",
    topic: "Transactions & ACID",
    q: "In ACID properties, which property ensures a transaction either executes completely or not at all?",
    options: ["Atomicity", "Consistency", "Isolation", "Durability"],
    answer: 0,
    explanation: "Atomicity guarantees all-or-nothing execution via undo/redo transaction logs.",
  },
  {
    id: "dbms-3",
    subjectCode: "BCS501",
    topic: "Concurrency Control",
    q: "Which locking protocol guarantees conflict serializability in DBMS schedules?",
    options: ["Deadlock Prevention", "Two-Phase Locking (2PL)", "Wait-Die Only", "Unordered Indexing"],
    answer: 1,
    explanation: "Strict Two-Phase Locking (growing phase then shrinking phase) guarantees conflict serializability.",
  },
  // Operating Systems (BCS401)
  {
    id: "os-1",
    subjectCode: "BCS401",
    topic: "CPU Scheduling",
    q: "Which CPU scheduling algorithm can cause starvation for long burst-time processes?",
    options: ["Round Robin", "FCFS", "Shortest Job First (SJF)", "FIFO"],
    answer: 2,
    explanation: "SJF continually schedules shorter arriving jobs ahead of long jobs, potentially starving long processes.",
  },
  {
    id: "os-2",
    subjectCode: "BCS401",
    topic: "Deadlocks",
    q: "Which algorithm is used by an Operating System for Deadlock Avoidance?",
    options: ["Bellman-Ford Algorithm", "Banker's Algorithm", "Peterson's Algorithm", "LRU Replacement"],
    answer: 1,
    explanation: "Dijkstra's Banker's Algorithm checks safe sequences before allocating resources to prevent unsafe states.",
  },
  {
    id: "os-3",
    subjectCode: "BCS401",
    topic: "Virtual Memory",
    q: "Belady's Anomaly (more page faults when frames increase) can occur in which page replacement policy?",
    options: ["Optimal", "LRU", "FIFO", "LFU"],
    answer: 2,
    explanation: "FIFO is not a stack algorithm and can exhibit Belady's Anomaly, whereas LRU and Optimal never do.",
  },
  // Computer Networks (BCS603 / CN)
  {
    id: "cn-1",
    subjectCode: "BCS603",
    topic: "Transport Layer",
    q: "Which transport layer protocol provides reliable, connection-oriented, ordered byte-stream delivery?",
    options: ["UDP", "ICMP", "TCP", "ARP"],
    answer: 2,
    explanation: "TCP uses 3-way handshake, ACKs, sequence numbers, and flow/congestion control for reliable delivery.",
  },
  {
    id: "cn-2",
    subjectCode: "BCS603",
    topic: "OSI Layers",
    q: "At which OSI layer do IP routers forward packets using logical IP addresses?",
    options: ["Data Link Layer (Layer 2)", "Network Layer (Layer 3)", "Session Layer (Layer 5)", "Physical Layer (Layer 1)"],
    answer: 1,
    explanation: "Routers operate at Layer 3 (Network Layer) handling IP addressing and routing.",
  },
  // AI / ML (BAI501 / BCS701)
  {
    id: "ml-1",
    subjectCode: "BAI501",
    topic: "Regularization",
    q: "In Machine Learning, L1 regularization (Lasso) tends to produce:",
    options: ["Sparse weights (exact zeros)", "Infinite variance", "Zero bias always", "Higher tree depth"],
    answer: 0,
    explanation: "L1 adds |w| penalty whose diamond constraint geometry forces less important feature weights to zero.",
  },
  {
    id: "ml-2",
    subjectCode: "BAI501",
    topic: "Gradient Descent & Trees",
    q: "Which metric does the ID3 Decision Tree algorithm maximize when choosing split attributes?",
    options: ["Euclidean Distance", "Information Gain", "Cosine Similarity", "Mean Squared Bias"],
    answer: 1,
    explanation: "ID3 picks the attribute yielding the highest Information Gain (maximum reduction in Entropy).",
  },
  // Theory of Automata & Compiler Design
  {
    id: "toc-1",
    subjectCode: "BCS402",
    topic: "Finite Automata",
    q: "Which type of grammar in the Chomsky Hierarchy generates Regular Languages?",
    options: ["Type-0 (Unrestricted)", "Type-1 (Context-Sensitive)", "Type-2 (Context-Free)", "Type-3 (Regular)"],
    answer: 3,
    explanation: "Type-3 grammars (regular expressions / finite automata DFA & NFA) recognize regular languages.",
  },
  {
    id: "cd-1",
    subjectCode: "BCS602",
    topic: "Compiler Phases",
    q: "Which phase of a compiler converts source code characters into a stream of tokens?",
    options: ["Syntax Analysis", "Lexical Analysis", "Semantic Analysis", "Code Optimization"],
    answer: 1,
    explanation: "The Lexical Analyzer (Scanner) groups characters into tokens like keywords, identifiers, and operators.",
  },
];

export interface ResolvedSubjectContext {
  subject: {
    id: string;
    code: string;
    name: string;
    short_name?: string | null;
    description?: string | null;
    credits?: number;
  } | null;
  units: Array<{
    id: string;
    unit_number: number;
    title: string;
    topics: string[];
  }>;
  resources: Array<{
    id: string;
    title: string;
    resource_type: string;
    file_name: string;
    download_count: number;
  }>;
}

export async function lookupAcademicContext(params: {
  subjectId?: string | null;
  subjectCode?: string | null;
  query?: string;
}): Promise<ResolvedSubjectContext> {
  const qLower = (params.query || "").trim().toLowerCase();

  if (!isSupabaseConfigured()) {
    const sub =
      (params.subjectId &&
        DEFAULT_ACADEMIC_CATALOG.subjects.find((s) => s.id === params.subjectId)) ||
      (params.subjectCode &&
        DEFAULT_ACADEMIC_CATALOG.subjects.find(
          (s) => s.code.toLowerCase() === params.subjectCode!.toLowerCase()
        )) ||
      (qLower
        ? DEFAULT_ACADEMIC_CATALOG.subjects.find(
            (s) =>
              s.name.toLowerCase().includes(qLower) ||
              s.code.toLowerCase().includes(qLower) ||
              (s.units ?? []).some(
                (u) =>
                  u.title.toLowerCase().includes(qLower) ||
                  u.topics.some((t) => t.toLowerCase().includes(qLower))
              )
          )
        : undefined) ||
      null;

    const db = getLocalDb();
    const resources = sub
      ? (db
          .prepare(
            "SELECT id, title, resource_type, file_name, download_count FROM resources WHERE status = 'approved' AND subject_id = ? ORDER BY download_count DESC LIMIT 5"
          )
          .all(sub.id) as ResolvedSubjectContext["resources"])
      : [];

    return {
      subject: sub
        ? {
            id: sub.id,
            code: sub.code,
            name: sub.name,
            short_name: sub.short_name,
            description: sub.description,
            credits: sub.credits,
          }
        : null,
      units: (sub?.units ?? []).map((u) => ({
        id: u.id,
        unit_number: u.unit_number,
        title: u.title,
        topics: u.topics ?? [],
      })),
      resources,
    };
  }

  const admin = createAdminClient();
  const dbClient = admin ?? (await createClient());
  if (!dbClient) {
    return { subject: null, units: [], resources: [] };
  }

  let subject: ResolvedSubjectContext["subject"] = null;

  if (params.subjectId) {
    const { data } = await dbClient
      .from("subjects")
      .select("id, code, name, short_name, description, credits")
      .eq("id", params.subjectId)
      .maybeSingle();
    if (data) subject = data;
  } else if (params.subjectCode) {
    const { data } = await dbClient
      .from("subjects")
      .select("id, code, name, short_name, description, credits")
      .ilike("code", params.subjectCode.trim())
      .limit(1);
    if (data?.[0]) subject = data[0];
  } else if (qLower) {
    const tokens = qLower
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3)
      .slice(0, 4);

    if (tokens.length > 0) {
      const { data: unitMatches } = await dbClient
        .from("units")
        .select("subject_id, title")
        .ilike("title", `%${tokens[0]}%`)
        .limit(3);

      const candidateSubId = unitMatches?.[0]?.subject_id;
      if (candidateSubId) {
        const { data } = await dbClient
          .from("subjects")
          .select("id, code, name, short_name, description, credits")
          .eq("id", candidateSubId)
          .maybeSingle();
        if (data) subject = data;
      }

      if (!subject) {
        const { data: subMatches } = await dbClient
          .from("subjects")
          .select("id, code, name, short_name, description, credits")
          .or(`code.ilike.%${tokens[0]}%,name.ilike.%${tokens[0]}%,short_name.ilike.%${tokens[0]}%`)
          .limit(1);
        if (subMatches?.[0]) subject = subMatches[0];
      }
    }
  }

  if (!subject) {
    return { subject: null, units: [], resources: [] };
  }

  const [unitsRes, resourcesRes] = await Promise.all([
    dbClient
      .from("units")
      .select("id, unit_number, title, topics")
      .eq("subject_id", subject.id)
      .order("unit_number"),
    dbClient
      .from("resources")
      .select("id, title, resource_type, file_name, download_count")
      .eq("status", "approved")
      .eq("subject_id", subject.id)
      .order("download_count", { ascending: false })
      .limit(6),
  ]);

  return {
    subject,
    units: (unitsRes.data ?? []) as ResolvedSubjectContext["units"],
    resources: (resourcesRes.data ?? []) as ResolvedSubjectContext["resources"],
  };
}
