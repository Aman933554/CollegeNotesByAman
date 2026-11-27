import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { DEFAULT_ACADEMIC_CATALOG } from "@/lib/academic-catalog";
import { generatePdfBuffer, wrapPdfLine, type PdfTextLine } from "@/lib/pdf-generator";
import { hashPassword } from "@/lib/local-session";
import type { Profile, ResourceItem } from "@/types/database";

function resolveDataDir(): string {
  if (process.env.STUDYVERSE_DATA_DIR) {
    return process.env.STUDYVERSE_DATA_DIR;
  }
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), "studyverse-data");
  }
  return path.join(process.cwd(), "data");
}

const DATA_DIR = resolveDataDir();
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DB_PATH = path.join(DATA_DIR, "studyverse.db");

let dbInstance: DatabaseSync | null = null;

function generateRefCode(db: DatabaseSync): string {
  for (;;) {
    const code = "SV-" + randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
    const existing = db.prepare("SELECT id FROM profiles WHERE referral_code = ?").get(code);
    if (!existing) return code;
  }
}

function writeSeedPdf(
  fileRelPath: string,
  title: string,
  subtitle: string,
  sections: Array<{ heading: string; body: string[] }>
): number {
  const fullPath = path.join(UPLOADS_DIR, fileRelPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });

  const lines: PdfTextLine[] = [
    { text: "STUDYVERSE - B.Tech CSE & CSE (AI & ML) Learning Ecosystem", size: 14, bold: true },
    { text: title, size: 13, bold: true },
    { text: subtitle, size: 10 },
    { text: " ", size: 8 },
  ];

  for (const sec of sections) {
    lines.push({ text: sec.heading, size: 11, bold: true });
    for (const para of sec.body) {
      for (const wrapped of wrapPdfLine(para, 84)) {
        lines.push({ text: wrapped, size: 9 });
      }
    }
    lines.push({ text: " ", size: 6 });
  }

  const bytes = generatePdfBuffer(lines);
  fs.writeFileSync(fullPath, bytes);
  return bytes.byteLength;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      avatar_url TEXT,
      role TEXT NOT NULL DEFAULT 'student',
      college_name TEXT,
      university TEXT DEFAULT 'AKTU',
      state TEXT,
      branch_id TEXT,
      academic_year_id TEXT,
      semester_id TEXT,
      enrollment_number TEXT,
      bio TEXT,
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      referral_code TEXT UNIQUE,
      referred_by TEXT,
      points INTEGER NOT NULL DEFAULT 10,
      weekly_goal_target INTEGER NOT NULL DEFAULT 5,
      is_active INTEGER NOT NULL DEFAULT 1,
      last_active_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_interests (
      user_id TEXT NOT NULL,
      interest TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, interest)
    );

    CREATE TABLE IF NOT EXISTS user_streaks (
      user_id TEXT PRIMARY KEY,
      current_streak INTEGER NOT NULL DEFAULT 1,
      longest_streak INTEGER NOT NULL DEFAULT 1,
      last_activity_date TEXT,
      weekly_completed_count INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_achievements (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      badge_slug TEXT NOT NULL,
      badge_name TEXT NOT NULL,
      badge_description TEXT,
      icon TEXT DEFAULT 'Award',
      awarded_at TEXT NOT NULL,
      UNIQUE (user_id, badge_slug)
    );

    CREATE TABLE IF NOT EXISTS user_activity (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      activity_type TEXT NOT NULL,
      title TEXT NOT NULL,
      points_earned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      challenge_type TEXT NOT NULL,
      challenge_key TEXT NOT NULL,
      subject_code TEXT,
      score INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      points_awarded INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      UNIQUE (user_id, challenge_type, challenge_key)
    );

    CREATE TABLE IF NOT EXISTS referrals (
      id TEXT PRIMARY KEY,
      referrer_id TEXT NOT NULL,
      referred_user_id TEXT NOT NULL UNIQUE,
      referral_code_used TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'completed',
      points_awarded INTEGER NOT NULL DEFAULT 50,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS referral_rewards (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      referral_id TEXT,
      points INTEGER NOT NULL,
      reward_type TEXT NOT NULL,
      description TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS resources (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      category_id TEXT NOT NULL,
      resource_type TEXT NOT NULL,
      branch_id TEXT NOT NULL,
      academic_year_id TEXT NOT NULL,
      semester_id TEXT NOT NULL,
      subject_id TEXT NOT NULL,
      unit_id TEXT,
      uploaded_by TEXT,
      file_path TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_size_bytes INTEGER NOT NULL DEFAULT 0,
      mime_type TEXT NOT NULL DEFAULT 'application/pdf',
      university TEXT DEFAULT 'AKTU',
      exam_year INTEGER,
      exam_session TEXT,
      exam_type TEXT,
      topics_json TEXT NOT NULL DEFAULT '[]',
      tags_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'approved',
      rejection_reason TEXT,
      download_count INTEGER NOT NULL DEFAULT 0,
      view_count INTEGER NOT NULL DEFAULT 0,
      avg_rating REAL NOT NULL DEFAULT 0,
      rating_count INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookmark_collections (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      color TEXT DEFAULT '#3B82F6',
      created_at TEXT NOT NULL,
      UNIQUE (user_id, name)
    );

    CREATE TABLE IF NOT EXISTS bookmarks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      resource_id TEXT NOT NULL,
      collection_id TEXT,
      collection_name TEXT NOT NULL DEFAULT 'Saved',
      notes_memo TEXT,
      created_at TEXT NOT NULL,
      UNIQUE (user_id, resource_id)
    );

    CREATE TABLE IF NOT EXISTS subject_bookmarks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      subject_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE (user_id, subject_id)
    );

    CREATE TABLE IF NOT EXISTS downloads (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      resource_id TEXT NOT NULL,
      downloaded_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS resource_views (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      resource_id TEXT NOT NULL,
      viewed_at TEXT NOT NULL,
      UNIQUE (user_id, resource_id)
    );

    CREATE TABLE IF NOT EXISTS ratings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      resource_id TEXT NOT NULL,
      rating INTEGER NOT NULL,
      review TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (user_id, resource_id)
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      resource_id TEXT,
      post_id TEXT,
      comment_id TEXT,
      reason TEXT NOT NULL,
      details TEXT,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'system',
      link_url TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'info',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contributor_applications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      branch_id TEXT,
      semester_id TEXT,
      college_name TEXT,
      motivation TEXT NOT NULL,
      sample_work_url TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      reviewer_notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS community_groups (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT,
      group_type TEXT NOT NULL DEFAULT 'general',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS community_posts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      group_id TEXT,
      subject_id TEXT,
      branch_id TEXT,
      semester_id TEXT,
      post_type TEXT NOT NULL DEFAULT 'question',
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      shared_resource_id TEXT,
      likes_count INTEGER NOT NULL DEFAULT 0,
      comments_count INTEGER NOT NULL DEFAULT 0,
      is_resolved INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS community_comments (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      content TEXT NOT NULL,
      likes_count INTEGER NOT NULL DEFAULT 0,
      is_accepted_answer INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS community_likes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      post_id TEXT,
      comment_id TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_conversations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      mode TEXT NOT NULL DEFAULT 'assistant',
      branch_id TEXT,
      semester_id TEXT,
      subject_id TEXT,
      weak_topics_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS support_messages (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_sessions (
      user_id TEXT PRIMARY KEY,
      last_seen_at TEXT NOT NULL,
      current_page TEXT DEFAULT '/dashboard',
      updated_at TEXT NOT NULL
    );
  `);

  const profileCols = db
    .prepare("PRAGMA table_info(profiles)")
    .all() as Array<{ name: string }>;
  const existingCols = new Set(profileCols.map((c) => c.name));
  if (!existingCols.has("auth_provider")) {
    db.exec("ALTER TABLE profiles ADD COLUMN auth_provider TEXT NOT NULL DEFAULT 'email';");
  }
  if (!existingCols.has("email_verified")) {
    db.exec("ALTER TABLE profiles ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 1;");
  }
  if (!existingCols.has("last_login_at")) {
    db.exec("ALTER TABLE profiles ADD COLUMN last_login_at TEXT;");
    db.exec("UPDATE profiles SET last_login_at = COALESCE(last_active_at, created_at) WHERE last_login_at IS NULL;");
  }
}

export function logLocalActivity(
  db: DatabaseSync,
  userId: string,
  activityType: string,
  title: string,
  pointsEarned = 0
) {
  db.prepare(
    "INSERT INTO user_activity (id, user_id, activity_type, title, points_earned, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(randomUUID(), userId, activityType, title.slice(0, 120), pointsEarned, new Date().toISOString());
}

function seedLocalData(db: DatabaseSync) {
  const existingUser = db.prepare("SELECT id FROM profiles LIMIT 1").get();
  if (existingUser) return;

  const now = new Date().toISOString();
  const cse = DEFAULT_ACADEMIC_CATALOG.branches[0];
  const aiml = DEFAULT_ACADEMIC_CATALOG.branches[1];
  const y1 = DEFAULT_ACADEMIC_CATALOG.academicYears[0];
  const y2 = DEFAULT_ACADEMIC_CATALOG.academicYears[1];
  const y3 = DEFAULT_ACADEMIC_CATALOG.academicYears[2];
  const y4 = DEFAULT_ACADEMIC_CATALOG.academicYears[3];
  const sems = DEFAULT_ACADEMIC_CATALOG.semesters;
  const cats = DEFAULT_ACADEMIC_CATALOG.categories;

  const adminId = "00000000-0000-4000-9000-000000000001";
  const contribId = "00000000-0000-4000-9000-000000000002";

  const insertUser = db.prepare(`
    INSERT INTO profiles (id, email, password_hash, full_name, role, college_name, university, state, branch_id, academic_year_id, semester_id, onboarding_completed, referral_code, points, is_active, last_active_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 1, ?, ?, ?)
  `);

  insertUser.run(
    adminId,
    "admin@studyverse.app",
    hashPassword("Admin@12345"),
    "STUDYVERSE Admin",
    "admin",
    "AKTU Central",
    "AKTU",
    "Uttar Pradesh",
    cse.id,
    y4.id,
    sems[6].id,
    "SV-ADMIN1",
    120,
    now,
    now,
    now
  );

  insertUser.run(
    contribId,
    "contributor@studyverse.app",
    hashPassword("Contrib@12345"),
    "Senior Notes Contributor",
    "contributor",
    "KIET Group of Institutions",
    "AKTU",
    "Uttar Pradesh",
    aiml.id,
    y3.id,
    sems[4].id,
    "SV-CONTRIB",
    95,
    now,
    now,
    now
  );

  db.prepare(
    "INSERT INTO user_streaks (user_id, current_streak, longest_streak, last_activity_date, weekly_completed_count, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(adminId, 5, 5, now.slice(0, 10), 4, now);

  db.prepare(
    "INSERT INTO user_streaks (user_id, current_streak, longest_streak, last_activity_date, weekly_completed_count, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(contribId, 3, 4, now.slice(0, 10), 3, now);

  // Helper to lookup subject
  const findSub = (code: string, branchId: string) =>
    DEFAULT_ACADEMIC_CATALOG.subjects.find(
      (s) => s.code === code && s.branch_id === branchId
    ) || DEFAULT_ACADEMIC_CATALOG.subjects[0];

  const seedResources = [
    {
      id: "10000000-0000-4000-8000-000000000001",
      title: "BAS103 Engineering Mathematics-I Complete Unit 1-5 Notes",
      description: "Matrices, rank, eigenvalues, Cayley-Hamilton, Leibnitz theorem, multiple integrals & vector calculus solved examples.",
      catSlug: "notes",
      sub: findSub("BAS103", cse.id),
      year: y1,
      examYear: null,
      examSession: null,
      examType: null,
      topics: ["Matrices", "Eigenvalues", "Leibnitz Theorem", "Vector Calculus"],
      sections: [
        {
          heading: "Unit 1: Matrices & Linear Algebra",
          body: [
            "Rank of a matrix via Echelon form and Normal form. Consistent and inconsistent linear systems (AX = B).",
            "Cayley-Hamilton Theorem: Every square matrix satisfies its own characteristic equation |A - lambda*I| = 0.",
          ],
        },
        {
          heading: "Unit 2-3: Differential Calculus & Taylor Series",
          body: [
            "Leibnitz Theorem gives the nth derivative of a product u*v. Euler's theorem applies to homogeneous functions of degree n.",
            "Lagrange's Method of Undetermined Multipliers solves constrained maxima/minima problems.",
          ],
        },
        {
          heading: "Unit 4-5: Multiple Integrals & Vector Calculus",
          body: [
            "Beta-Gamma relation, Dirichlet's integral for volumes, Green's, Stokes', and Gauss Divergence Theorems.",
          ],
        },
      ],
    },
    {
      id: "10000000-0000-4000-8000-000000000002",
      title: "BCS101 Programming for Problem Solving (C Language) Notes",
      description: "Complete Sem 1 C programming unit notes with pointers, recursion, structures, dynamic memory & file I/O.",
      catSlug: "notes",
      sub: findSub("BCS101", cse.id),
      year: y1,
      examYear: null,
      examSession: null,
      examType: null,
      topics: ["C Programming", "Pointers", "Recursion", "File Handling"],
      sections: [
        {
          heading: "Algorithms, Flowcharts & C Basics",
          body: [
            "Storage classes in C: auto, extern, static, and register. Operator precedence and type conversion rules.",
          ],
        },
        {
          heading: "Functions, Arrays, Pointers & Dynamic Memory",
          body: [
            "Call by value vs call by reference using pointers. Dynamic allocation with malloc(), calloc(), realloc(), and free().",
            "File operations using FILE *fp = fopen(\"data.txt\", \"r\"); fprintf(), fscanf(), and fclose().",
          ],
        },
      ],
    },
    {
      id: "10000000-0000-4000-8000-000000000003",
      title: "BCS301 Data Structures Complete Handwritten & Typed Notes",
      description: "Linked lists, stacks, queues, BST, AVL rotations, B-Trees, Dijkstra, Prim, Kruskal & hashing for AKTU Sem 3.",
      catSlug: "notes",
      sub: findSub("BCS301", cse.id),
      year: y2,
      examYear: null,
      examSession: null,
      examType: null,
      topics: ["AVL Trees", "Linked Lists", "Dijkstra", "Hashing", "B-Trees"],
      sections: [
        {
          heading: "Unit 1-2: Asymptotic Complexity, Lists, Stacks & Queues",
          body: [
            "Big-O, Omega, and Theta notations. Singly, doubly, and circular linked lists. Infix to Postfix conversion using Stack.",
          ],
        },
        {
          heading: "Unit 3-4: Sorting, Hashing & Balanced Trees",
          body: [
            "Merge Sort O(n log n), Quick Sort average O(n log n), Heap Sort. AVL tree LL, RR, LR, RL rotations.",
          ],
        },
        {
          heading: "Unit 5: Graph Algorithms",
          body: [
            "BFS (Queue) and DFS (Stack), Prim's and Kruskal's Minimum Spanning Tree, Dijkstra's single-source shortest path.",
          ],
        },
      ],
    },
    {
      id: "10000000-0000-4000-8000-000000000004",
      title: "BCS401 Operating Systems Unit 1-5 Exam Revision Notes",
      description: "CPU scheduling, critical section, semaphores, Banker's algorithm, paging, LRU & disk scheduling.",
      catSlug: "notes",
      sub: findSub("BCS401", cse.id),
      year: y2,
      examYear: null,
      examSession: null,
      examType: null,
      topics: ["CPU Scheduling", "Deadlocks", "Banker Algorithm", "Virtual Memory"],
      sections: [
        {
          heading: "Process Management & CPU Scheduling",
          body: [
            "Process states, PCB, context switching. FCFS, SJF, SRTF, Round Robin, and Priority scheduling numericals.",
          ],
        },
        {
          heading: "Deadlocks & Memory Management",
          body: [
            "Coffman conditions, Banker's safety algorithm. Paging, TLB, Demand Paging, FIFO, Optimal, and LRU page replacement.",
          ],
        },
      ],
    },
    {
      id: "10000000-0000-4000-8000-000000000005",
      title: "BCS501 Database Management System (DBMS) Complete Notes",
      description: "ER modeling, relational algebra, SQL, normalization (1NF-BCNF), ACID & Two-Phase Locking.",
      catSlug: "notes",
      sub: findSub("BCS501", cse.id),
      year: y3,
      examYear: null,
      examSession: null,
      examType: null,
      topics: ["Normalization", "BCNF", "SQL", "ACID", "Two-Phase Locking"],
      sections: [
        {
          heading: "Normalization & Functional Dependencies",
          body: [
            "1NF (atomic values), 2NF (no partial dependency), 3NF (no transitive dependency), BCNF (every determinant is a superkey).",
          ],
        },
        {
          heading: "Transactions & Concurrency Control",
          body: [
            "Conflict serializability via precedence graph. Strict Two-Phase Locking (2PL) and timestamp ordering.",
          ],
        },
      ],
    },
    {
      id: "10000000-0000-4000-8000-000000000006",
      title: "BAI501 Machine Learning Unit 1-5 Complete Notes (AI & ML)",
      description: "Gradient descent, Linear/Logistic Regression, SVM kernels, Decision Trees, Random Forest, XGBoost & K-Means.",
      catSlug: "notes",
      sub: findSub("BAI501", aiml.id),
      year: y3,
      examYear: null,
      examSession: null,
      examType: null,
      topics: ["Gradient Descent", "SVM", "Decision Trees", "Random Forest", "PCA"],
      sections: [
        {
          heading: "Supervised Learning & Optimization",
          body: [
            "Bias-Variance tradeoff, L1 (Lasso) vs L2 (Ridge) regularization, Logistic Regression log-loss, and SVM kernel trick.",
          ],
        },
        {
          heading: "Ensembles & Unsupervised Learning",
          body: [
            "Bagging (Random Forest), Boosting (AdaBoost, Gradient Boosting), K-Means clustering, and PCA dimensionality reduction.",
          ],
        },
      ],
    },
    {
      id: "10000000-0000-4000-8000-000000000007",
      title: "BAI701 Deep Learning & Neural Networks Complete Notes",
      description: "Backpropagation, Adam optimizer, CNNs (ResNet/VGG), LSTM/GRU, VAEs, GANs & Transformers.",
      catSlug: "notes",
      sub: findSub("BAI701", aiml.id),
      year: y4,
      examYear: null,
      examSession: null,
      examType: null,
      topics: ["Backpropagation", "CNN", "LSTM", "Transformers", "GANs"],
      sections: [
        {
          heading: "Neural Networks, CNNs & Sequence Models",
          body: [
            "Activation functions (ReLU, GELU, Softmax), BatchNorm, Residual connections in ResNet, LSTM forget/input/output gates.",
          ],
        },
        {
          heading: "Transformers & Generative Deep Learning",
          body: [
            "Scaled Dot-Product Self-Attention, Variational Autoencoders (VAE), and Generative Adversarial Networks (GANs).",
          ],
        },
      ],
    },
    // PYQs
    {
      id: "10000000-0000-4000-8000-000000000008",
      title: "BCS301 Data Structures AKTU End-Sem Question Paper 2024",
      description: "Official AKTU Odd Semester 2024 End-Sem paper covering AVL trees, B-Trees, Dijkstra & hashing.",
      catSlug: "pyq",
      sub: findSub("BCS301", cse.id),
      year: y2,
      examYear: 2024,
      examSession: "odd",
      examType: "end-sem",
      topics: ["AVL Trees", "B-Trees", "Dijkstra", "Hashing"],
      sections: [
        {
          heading: "Section A (2 Marks Each)",
          body: [
            "1. Define asymptotic notations. 2. Differentiate stack and queue. 3. What is collision in hashing? 4. Define AVL balance factor.",
          ],
        },
        {
          heading: "Section B & C (10 Marks Long Questions)",
          body: [
            "Q1. Construct an AVL tree by inserting: 14, 17, 11, 7, 53, 4, 13, 12, 8.",
            "Q2. Explain Dijkstra's shortest path algorithm with step-by-step trace.",
          ],
        },
      ],
    },
    {
      id: "10000000-0000-4000-8000-000000000009",
      title: "BCS501 DBMS AKTU End-Sem Question Paper 2024",
      description: "AKTU 5th Sem DBMS End-Sem paper with normalization proofs, SQL queries & 2PL concurrency.",
      catSlug: "pyq",
      sub: findSub("BCS501", cse.id),
      year: y3,
      examYear: 2024,
      examSession: "odd",
      examType: "end-sem",
      topics: ["Normalization", "BCNF", "Conflict Serializability", "Two-Phase Locking"],
      sections: [
        {
          heading: "Section A & B",
          body: [
            "1. State ACID properties. 2. Normalize R(A,B,C,D,E) with FDs {AB->C, C->D, D->E} up to BCNF.",
            "3. Check whether schedule S is conflict serializable using precedence graph.",
          ],
        },
      ],
    },
    {
      id: "10000000-0000-4000-8000-000000000010",
      title: "BAI501 Machine Learning AKTU End-Sem PYQ 2024",
      description: "CSE (AI & ML) 5th Semester Machine Learning university question paper.",
      catSlug: "pyq",
      sub: findSub("BAI501", aiml.id),
      year: y3,
      examYear: 2024,
      examSession: "odd",
      examType: "end-sem",
      topics: ["SVM", "Decision Trees", "Gradient Descent", "PCA"],
      sections: [
        {
          heading: "Exam Questions",
          body: [
            "Q1. Derive gradient descent update rule for Linear Regression. Q2. Explain Decision Tree ID3 Information Gain with example.",
            "Q3. Explain SVM soft margin and kernel trick.",
          ],
        },
      ],
    },
    // Assignments & Practicals
    {
      id: "10000000-0000-4000-8000-000000000011",
      title: "BCS501 DBMS Normalization & SQL Assignment Solutions",
      description: "Solved tutorial assignment covering 15 SQL queries, ER diagram & BCNF decomposition proofs.",
      catSlug: "assignment",
      sub: findSub("BCS501", cse.id),
      year: y3,
      examYear: null,
      examSession: null,
      examType: null,
      topics: ["SQL", "Normalization", "ER Diagram"],
      sections: [
        {
          heading: "Solved Problems",
          body: [
            "Includes complete SQL JOIN, GROUP BY, HAVING queries and canonical cover minimization steps.",
          ],
        },
      ],
    },
    {
      id: "10000000-0000-4000-8000-000000000012",
      title: "BCS301 Data Structures Lab Manual & Viva Questions",
      description: "Complete C/C++ lab programs for Linked List, Stack, Queue, BST, AVL, BFS/DFS + 25 Viva Q&A.",
      catSlug: "lab-manual",
      sub: findSub("BCS301", cse.id),
      year: y2,
      examYear: null,
      examSession: null,
      examType: "practical",
      topics: ["DSA Lab", "Viva Questions", "C Programs"],
      sections: [
        {
          heading: "Lab Experiments & Viva Preparation",
          body: [
            "Experiment 1-10: Array ops, Singly/Doubly Linked List, Infix-Postfix, BST traversals, Quick/Merge Sort, BFS/DFS.",
            "Viva Q&A: Why is Quick Sort preferred over Merge Sort for arrays? How does hashing achieve O(1) lookup?",
          ],
        },
      ],
    },
  ];

  const insertResource = db.prepare(`
    INSERT INTO resources (
      id, title, description, category_id, resource_type, branch_id, academic_year_id, semester_id, subject_id,
      uploaded_by, file_path, file_name, file_size_bytes, mime_type, university, exam_year, exam_session, exam_type,
      topics_json, tags_json, status, download_count, view_count, avg_rating, rating_count, is_featured, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'application/pdf', 'AKTU', ?, ?, ?, ?, '[]', 'approved', ?, ?, 4.8, 3, 1, ?, ?)
  `);

  for (const r of seedResources) {
    const cat = cats.find((c) => c.slug === r.catSlug) || cats[0];
    const relPath = `seeded/${r.id}.pdf`;
    const fileName = `${r.sub.code}_${r.catSlug}.pdf`;
    const size = writeSeedPdf(
      relPath,
      r.title,
      `${r.sub.code} - ${r.sub.name} | AKTU ${r.sub.branch?.short_name || "B.Tech"}`,
      r.sections
    );
    insertResource.run(
      r.id,
      r.title,
      r.description,
      cat.id,
      cat.slug,
      r.sub.branch_id,
      r.year.id,
      r.sub.semester_id,
      r.sub.id,
      contribId,
      relPath,
      fileName,
      size,
      r.examYear,
      r.examSession,
      r.examType,
      JSON.stringify(r.topics),
      Math.floor(Math.random() * 40) + 12,
      Math.floor(Math.random() * 80) + 30,
      now,
      now
    );
  }

  // Seed Community Groups & Starter Discussions
  const groups = [
    { id: "grp-1", slug: "general-btech", name: "General B.Tech Hub", desc: "Ask doubts, share exam strategies, and connect across all years.", type: "general" },
    { id: "grp-2", slug: "cse-core", name: "B.Tech CSE Community", desc: "Core CS: DSA, OS, DBMS, COA, Algorithms & Systems.", type: "branch" },
    { id: "grp-3", slug: "cse-aiml", name: "CSE (AI & ML) Community", desc: "Machine Learning, Deep Learning, NLP, Python & GenAI discussions.", type: "branch" },
    { id: "grp-4", slug: "aktu-exam-prep", name: "AKTU Exam & PYQ Prep", desc: "University exam strategy, 10-mark answer writing & last-minute prep.", type: "general" },
  ];
  const insertGroup = db.prepare(
    "INSERT INTO community_groups (id, slug, name, description, group_type, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  );
  for (const g of groups) {
    insertGroup.run(g.id, g.slug, g.name, g.desc, g.type, now);
  }

  db.prepare(
    `INSERT INTO community_posts (id, user_id, group_id, subject_id, post_type, title, content, likes_count, comments_count, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'question', ?, ?, 4, 1, ?, ?)`
  ).run(
    "post-1",
    contribId,
    "grp-2",
    findSub("BCS301", cse.id).id,
    "Best approach to remember AVL Tree LL, RR, LR, RL rotations for AKTU 10-mark questions?",
    "Always draw the balance factor (height(left) - height(right)) at each node after every insertion. Fix the first unbalanced ancestor on the path up!",
    now,
    now
  );

  db.prepare(
    `INSERT INTO community_comments (id, post_id, user_id, content, likes_count, created_at)
     VALUES (?, 'post-1', ?, ?, 2, ?)`
  ).run(
    "cmt-1",
    adminId,
    "Tip: For LR rotation, perform Left rotation on the left child first, then Right rotation on the unbalanced node. Practice 2 full examples from the BCS301 PYQ.",
    now
  );

  // Seed Announcements
  db.prepare(
    "INSERT INTO announcements (id, title, content, priority, is_active, created_at) VALUES (?, ?, ?, 'important', 1, ?)"
  ).run(
    "ann-1",
    "Complete AKTU 1st–4th Year Unit-Wise Syllabus & Notes Live",
    "Explore updated unit-wise AKTU subjects, downloadable PDFs, PYQs, and AI Exam Preparation Mode across CSE and CSE (AI & ML).",
    now
  );
}

function ensureFullCatalogResources(db: DatabaseSync) {
  const countRow = db
    .prepare("SELECT COUNT(*) as cnt FROM resources")
    .get() as { cnt: number };
  if (Number(countRow?.cnt ?? 0) >= 200) return;

  const existingPairs = new Set<string>();
  const existingRows = db
    .prepare("SELECT subject_id, resource_type FROM resources")
    .all() as Array<{ subject_id: string; resource_type: string }>;
  for (const row of existingRows) {
    existingPairs.add(`${row.subject_id}::${row.resource_type}`);
  }

  const contribRow = db
    .prepare("SELECT id FROM profiles WHERE role IN ('contributor', 'admin') ORDER BY created_at ASC LIMIT 1")
    .get() as { id: string } | undefined;
  const uploaderId = contribRow?.id || "00000000-0000-4000-9000-000000000002";

  const cats = DEFAULT_ACADEMIC_CATALOG.categories;
  const notesCat = cats.find((c) => c.slug === "notes") || cats[0];
  const pyqCat = cats.find((c) => c.slug === "pyq") || cats[1];
  const assignCat = cats.find((c) => c.slug === "assignment") || cats[2];
  const labCat = cats.find((c) => c.slug === "lab-manual") || cats[3];

  const insertResource = db.prepare(`
    INSERT OR IGNORE INTO resources (
      id, title, description, category_id, resource_type, branch_id, academic_year_id, semester_id, subject_id,
      uploaded_by, file_path, file_name, file_size_bytes, mime_type, university, exam_year, exam_session, exam_type,
      topics_json, tags_json, status, download_count, view_count, avg_rating, rating_count, is_featured, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'application/pdf', 'AKTU', ?, ?, ?, ?, '[]', 'approved', ?, ?, ?, 4, 0, ?, ?)
  `);

  const baseTime = Date.now() - 1000 * 60 * 60 * 24;
  db.exec("BEGIN");
  try {
    DEFAULT_ACADEMIC_CATALOG.subjects.forEach((sub, idx) => {
      const sem =
        DEFAULT_ACADEMIC_CATALOG.semesters.find((s) => s.id === sub.semester_id) ||
        DEFAULT_ACADEMIC_CATALOG.semesters[0];
      const yearId = sem.academic_year_id;
      const units = sub.units ?? [];
      const unitTopics = units.flatMap((u) => u.topics ?? []).slice(0, 5);
      const unitSections =
        units.length > 0
          ? units.map((u) => ({
              heading: `Unit ${u.unit_number}: ${u.title}`,
              body: [
                u.description || `Key AKTU concepts and derivations for ${u.title}.`,
                `Topics Covered: ${(u.topics ?? []).join(", ")}.`,
              ],
            }))
          : [
              {
                heading: `${sub.code} ${sub.name} Complete Unit Overview`,
                body: [sub.description || "Complete unit-wise AKTU B.Tech exam revision guide."],
              },
            ];

      const specs = [
        {
          slot: 1,
          cat: notesCat,
          title: `${sub.code} ${sub.short_name || sub.name} Complete Unit 1-5 Notes`,
          desc: `Updated AKTU unit-wise revision notes covering ${unitTopics.slice(0, 3).join(", ") || sub.name}.`,
          examYear: null as number | null,
          examSession: null as "odd" | "even" | null,
          examType: null as string | null,
          dl: 18 + (idx % 25),
          views: 45 + (idx % 60),
          rating: 4.7,
          sections: unitSections,
        },
        {
          slot: 2,
          cat: pyqCat,
          title: `${sub.code} ${sub.short_name || sub.name} AKTU End-Sem Question Paper 2024`,
          desc: `University question paper (${sem.term_type === "odd" ? "Odd" : "Even"} Sem) with unit-wise 2-mark and 10-mark questions.`,
          examYear: 2024,
          examSession: sem.term_type,
          examType: "end-sem",
          dl: 14 + (idx % 20),
          views: 38 + (idx % 45),
          rating: 4.8,
          sections: [
            {
              heading: "Section A — Short Answer Questions (2 Marks Each)",
              body: unitTopics.map((t, i) => `Q${i + 1}. Define and explain ${t} with an example.`),
            },
            {
              heading: "Section B & C — Long Answer Questions (10 Marks Each)",
              body: units.map(
                (u) => `Unit ${u.unit_number} (${u.title}): Explain ${(u.topics ?? [])[0] || u.title} in detail.`
              ),
            },
          ],
        },
        {
          slot: 3,
          cat: assignCat,
          title: `${sub.code} ${sub.short_name || sub.name} Solved Assignment & Numericals`,
          desc: `Unit-wise solved tutorial problems and exam-ready practice questions for ${sub.code}.`,
          examYear: null,
          examSession: null,
          examType: null,
          dl: 10 + (idx % 16),
          views: 25 + (idx % 35),
          rating: 4.6,
          sections: unitSections.slice(0, 3),
        },
        {
          slot: 4,
          cat: labCat,
          title: `${sub.code} ${sub.short_name || sub.name} Lab Manual & Viva Q&A`,
          desc: `Practical experiments, algorithms/programs, and top 20 viva questions for ${sub.code}.`,
          examYear: null,
          examSession: null,
          examType: "practical",
          dl: 12 + (idx % 18),
          views: 30 + (idx % 40),
          rating: 4.7,
          sections: [
            {
              heading: "Practical Experiments & Lab Focus",
              body: units.map(
                (u, i) => `Experiment ${i + 1}: Implementation and analysis of ${(u.topics ?? [])[0] || u.title}.`
              ),
            },
            {
              heading: "Important External Viva Questions",
              body: unitTopics.map((t, i) => `${i + 1}. What are real-world applications and complexity of ${t}?`),
            },
          ],
        },
      ];

      for (const spec of specs) {
        if (existingPairs.has(`${sub.id}::${spec.cat.slug}`)) continue;
        const id = `20000000-0000-4000-8000-${String(idx + 1).padStart(4, "0")}0000000${spec.slot}`;
        const relPath = `seeded/${id}.pdf`;
        const fileName = `${sub.code}_${spec.cat.slug}.pdf`;
        const size = writeSeedPdf(
          relPath,
          spec.title,
          `${sub.code} - ${sub.name} | AKTU ${sem.name} (${sub.branch?.short_name || "B.Tech"})`,
          spec.sections
        );
        const ts = new Date(baseTime - idx * 60000 - spec.slot * 1000).toISOString();
        insertResource.run(
          id,
          spec.title,
          spec.desc,
          spec.cat.id,
          spec.cat.slug,
          sub.branch_id,
          yearId,
          sub.semester_id,
          sub.id,
          uploaderId,
          relPath,
          fileName,
          size,
          spec.examYear,
          spec.examSession,
          spec.examType,
          JSON.stringify(unitTopics),
          spec.dl,
          spec.views,
          spec.rating,
          ts,
          ts
        );
      }
    });
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getLocalDb(): DatabaseSync {
  if (!dbInstance) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    dbInstance = new DatabaseSync(DB_PATH);
    initSchema(dbInstance);
    seedLocalData(dbInstance);
    ensureFullCatalogResources(dbInstance);
  }
  return dbInstance;
}

export function getLocalUploadsDir(): string {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  return UPLOADS_DIR;
}

export function hydrateLocalProfile(row: Record<string, unknown> | undefined): Profile | null {
  if (!row) return null;
  const branch = DEFAULT_ACADEMIC_CATALOG.branches.find((b) => b.id === row.branch_id) ?? null;
  const academic_year =
    DEFAULT_ACADEMIC_CATALOG.academicYears.find((y) => y.id === row.academic_year_id) ?? null;
  const semester =
    DEFAULT_ACADEMIC_CATALOG.semesters.find((s) => s.id === row.semester_id) ?? null;

  return {
    id: String(row.id),
    email: String(row.email),
    full_name: String(row.full_name),
    avatar_url: row.avatar_url ? String(row.avatar_url) : null,
    role: (row.role as Profile["role"]) || "student",
    college_name: row.college_name ? String(row.college_name) : null,
    university: row.university ? String(row.university) : null,
    state: row.state ? String(row.state) : null,
    branch_id: row.branch_id ? String(row.branch_id) : null,
    academic_year_id: row.academic_year_id ? String(row.academic_year_id) : null,
    semester_id: row.semester_id ? String(row.semester_id) : null,
    enrollment_number: row.enrollment_number ? String(row.enrollment_number) : null,
    bio: row.bio ? String(row.bio) : null,
    onboarding_completed: Boolean(row.onboarding_completed),
    referral_code: row.referral_code ? String(row.referral_code) : null,
    referred_by: row.referred_by ? String(row.referred_by) : null,
    points: Number(row.points ?? 0),
    weekly_goal_target: Number(row.weekly_goal_target ?? 5),
    is_active: Boolean(row.is_active),
    auth_provider: row.auth_provider ? String(row.auth_provider) : "email",
    email_verified: row.email_verified !== undefined ? Boolean(row.email_verified) : true,
    last_login_at: row.last_login_at ? String(row.last_login_at) : (row.last_active_at ? String(row.last_active_at) : null),
    last_active_at: row.last_active_at ? String(row.last_active_at) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    branch,
    academic_year,
    semester,
  };
}

export function hydrateLocalResource(row: Record<string, unknown>, db?: DatabaseSync): ResourceItem {
  const category =
    DEFAULT_ACADEMIC_CATALOG.categories.find((c) => c.id === row.category_id) ?? null;
  const branch =
    DEFAULT_ACADEMIC_CATALOG.branches.find((b) => b.id === row.branch_id) ?? null;
  const semester =
    DEFAULT_ACADEMIC_CATALOG.semesters.find((s) => s.id === row.semester_id) ?? null;
  const subject =
    DEFAULT_ACADEMIC_CATALOG.subjects.find((s) => s.id === row.subject_id) ?? null;
  const unit = subject?.units?.find((u) => u.id === row.unit_id) ?? null;

  let uploader: ResourceItem["uploader"] = null;
  if (db && row.uploaded_by) {
    const uRow = db
      .prepare("SELECT id, full_name, avatar_url, role FROM profiles WHERE id = ?")
      .get(String(row.uploaded_by)) as Record<string, unknown> | undefined;
    if (uRow) {
      uploader = {
        id: String(uRow.id),
        full_name: String(uRow.full_name),
        avatar_url: uRow.avatar_url ? String(uRow.avatar_url) : null,
        role: uRow.role as Profile["role"],
      };
    }
  }

  return {
    id: String(row.id),
    title: String(row.title),
    description: row.description ? String(row.description) : null,
    category_id: String(row.category_id),
    resource_type: String(row.resource_type),
    branch_id: String(row.branch_id),
    academic_year_id: String(row.academic_year_id),
    semester_id: String(row.semester_id),
    subject_id: String(row.subject_id),
    unit_id: row.unit_id ? String(row.unit_id) : null,
    uploaded_by: row.uploaded_by ? String(row.uploaded_by) : null,
    file_path: String(row.file_path),
    file_url: `/api/files/${String(row.file_path)}`,
    file_name: String(row.file_name),
    file_size_bytes: Number(row.file_size_bytes ?? 0),
    mime_type: String(row.mime_type || "application/pdf"),
    university: row.university ? String(row.university) : "AKTU",
    exam_year: row.exam_year ? Number(row.exam_year) : null,
    exam_session: (row.exam_session as ResourceItem["exam_session"]) || null,
    exam_type: (row.exam_type as ResourceItem["exam_type"]) || null,
    topics: JSON.parse(String(row.topics_json || "[]")),
    tags: JSON.parse(String(row.tags_json || "[]")),
    status: (row.status as ResourceItem["status"]) || "approved",
    rejection_reason: row.rejection_reason ? String(row.rejection_reason) : null,
    download_count: Number(row.download_count ?? 0),
    view_count: Number(row.view_count ?? 0),
    avg_rating: Number(row.avg_rating ?? 0),
    rating_count: Number(row.rating_count ?? 0),
    is_featured: Boolean(row.is_featured),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    category,
    branch,
    semester,
    subject,
    unit,
    uploader,
  };
}

export function createLocalStudent(input: {
  email: string;
  password: string;
  fullName: string;
  collegeName?: string;
  university?: string;
  state?: string;
  branchId?: string;
  academicYearId?: string;
  semesterId?: string;
  referralCode?: string;
}): { profile: Profile | null; error?: string } {
  const db = getLocalDb();
  const cleanEmail = input.email.trim().toLowerCase();
  const existing = db.prepare("SELECT id FROM profiles WHERE email = ?").get(cleanEmail);
  if (existing) {
    return { profile: null, error: "An account with this email already exists." };
  }

  const id = randomUUID();
  const now = new Date().toISOString();
  const newRefCode = generateRefCode(db);

  let referrerId: string | null = null;
  const refInput = (input.referralCode || "").trim().toUpperCase();
  if (refInput) {
    const refRow = db
      .prepare("SELECT id FROM profiles WHERE referral_code = ?")
      .get(refInput) as { id: string } | undefined;
    if (refRow) referrerId = refRow.id;
  }

  db.prepare(
    `INSERT INTO profiles (
      id, email, password_hash, full_name, role, college_name, university, state,
      branch_id, academic_year_id, semester_id, onboarding_completed, referral_code,
      referred_by, points, is_active, auth_provider, email_verified, last_login_at, last_active_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, 'student', ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 1, 'email', 1, ?, ?, ?, ?)`
  ).run(
    id,
    cleanEmail,
    hashPassword(input.password),
    input.fullName.trim(),
    input.collegeName || null,
    input.university || "AKTU",
    input.state || null,
    input.branchId || null,
    input.academicYearId || null,
    input.semesterId || null,
    newRefCode,
    referrerId,
    referrerId ? 25 : 10,
    now,
    now,
    now,
    now
  );

  db.prepare(
    "INSERT INTO user_streaks (user_id, current_streak, longest_streak, last_activity_date, weekly_completed_count, updated_at) VALUES (?, 1, 1, ?, 1, ?)"
  ).run(id, now.slice(0, 10), now);

  logLocalActivity(db, id, "register", "Registered on STUDYVERSE via email", 10);

  db.prepare(
    "INSERT INTO user_achievements (id, user_id, badge_slug, badge_name, badge_description, icon, awarded_at) VALUES (?, ?, 'early-explorer', 'STUDYVERSE Pioneer', 'Joined the STUDYVERSE B.Tech learning ecosystem', 'Sparkles', ?)"
  ).run(randomUUID(), id, now);

  if (referrerId) {
    const refId = randomUUID();
    db.prepare(
      "INSERT INTO referrals (id, referrer_id, referred_user_id, referral_code_used, status, points_awarded, created_at) VALUES (?, ?, ?, ?, 'completed', 50, ?)"
    ).run(refId, referrerId, id, refInput, now);
    db.prepare("UPDATE profiles SET points = points + 50 WHERE id = ?").run(referrerId);
    db.prepare(
      "INSERT INTO referral_rewards (id, user_id, referral_id, points, reward_type, description, created_at) VALUES (?, ?, ?, 50, 'referral_signup', 'Earned 50 StudyVerse Points for inviting a friend', ?)"
    ).run(randomUUID(), referrerId, refId, now);
    db.prepare(
      "INSERT INTO notifications (id, user_id, title, message, type, link_url, is_read, created_at) VALUES (?, ?, 'Referral Reward Earned (+50 pts)!', 'A friend joined STUDYVERSE using your referral code.', 'system', '/referrals', 0, ?)"
    ).run(randomUUID(), referrerId, now);
  }

  const row = db.prepare("SELECT * FROM profiles WHERE id = ?").get(id) as Record<string, unknown>;
  return { profile: hydrateLocalProfile(row) };
}
