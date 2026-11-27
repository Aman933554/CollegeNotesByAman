# STUDYVERSE

> **Your Entire B.Tech Journey, One Platform.**

STUDYVERSE is a full-stack educational SaaS & installable Progressive Web App (PWA) built for **B.Tech CSE** and **B.Tech CSE (AI & ML)** students from **1st Year (Semester 1–2)** through **4th Year (Semester 7–8)**.

---

## Core Modules

- **Landing Page & Global Search (`Cmd/Ctrl + K`)**: Responsive showcase of branches, academic years, popular subjects, latest PYQs, recent notes, FAQ, and support.
- **Authentication & RBAC**: Supabase Auth (Email/Password, Google OAuth, Email Verification, Forgot/Reset Password) with `student`, `contributor`, and `admin` roles.
- **Student Dashboard**: Personalized overview with branch/year/semester profile, recently viewed resources, download history, saved bookmarks, announcements, and recommendations.
- **Notes Library (`/notes`)**: Unit-wise PDFs with inline PDF.js preview, offline PWA caching, bookmarking, 5-star ratings, and broken-file reporting.
- **PYQ Archive (`/pyqs`)**: Filter by Branch, Year, Semester, Subject, University, Exam Year, Odd/Even Session, and Mid/End-Sem, plus topic-frequency analytics when sufficient paper data exists.
- **Assignments & Practicals (`/assignments`, `/practicals`)**: Lab manuals, practical files, viva questions, lab programs, project reports, and previous lab papers.
- **Syllabus Explorer (`/syllabus`)**: Year/Semester/Subject/Unit-wise syllabus topics, subject codes, credits, and subject bookmarks.
- **AI Study Assistant & Exam Preparation Mode (`/ai-assistant`)**: Server-side Google Gemini integration for concept explanations, short notes, MCQ quizzes, 10-mark exam prep, code walkthroughs, and weak-topic tracking (runs in a clearly marked Demo Mode when `GEMINI_API_KEY` is not set).
- **Contributor Studio (`/contributor`)**: Approved contributors submit resources through an admin moderation workflow and edit/delete pending uploads.
- **Admin Console (`/admin`)**: Real-time PostgreSQL analytics & charts, resource approval queue, user/role management, contributor application review, academic catalog management, report resolution, and announcements.

---

## Technology Stack

- **Frontend**: Next.js (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React
- **State & Validation**: TanStack Query, React Hook Form, Zod
- **PDF Preview & PWA**: `pdfjs-dist`, `manifest.webmanifest`, Service Worker (`public/sw.js`)
- **Backend & Storage**: Supabase (PostgreSQL + Row Level Security + Auth + Storage)
- **AI**: Google Gemini API (server-side only via `/api/ai/chat`)

---

## Local Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```

Required variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only)
- `GEMINI_API_KEY` (server-only; optional — runs in Demo Mode if omitted)

### 3. Run Supabase Database Migrations
In your Supabase Dashboard -> **SQL Editor**, execute the four SQL files in order:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_and_storage.sql`
3. `supabase/migrations/003_seed_academic_data.sql`
4. `supabase/migrations/004_growth_community_engagement.sql`

This creates all core + growth tables (`profiles`, `user_roles`, `referrals`, `referral_rewards`, `user_achievements`, `user_streaks`, `community_posts`, `community_comments`, `community_likes`, `community_groups`, `user_activity`, `user_interests`, `quiz_attempts`, etc.), indexes, triggers, Row Level Security (RLS) policies, the `study-materials` private storage bucket, and AKTU-aligned CSE & CSE (AI & ML) seed subjects.

### 4. Create Your First Admin Account
1. Start the app (`npm run dev`) and register at `/register`.
2. In Supabase **SQL Editor**, promote your user to `admin`:
```sql
UPDATE public.profiles
SET role = 'admin',
    role_id = (SELECT id FROM public.roles WHERE name = 'admin')
WHERE email = 'your-admin-email@example.com';
```

### 5. Run Locally
```bash
npm run dev
```
Open `http://localhost:3000`.

---

## Deployment (Vercel)

1. Push the repository to GitHub.
2. Import the project in **Vercel**.
3. Add all environment variables from `.env.example` in Vercel Project Settings (`NEXT_PUBLIC_APP_URL` set to your production domain).
4. In Supabase Auth -> URL Configuration, add your production domain and `/auth/callback` to Redirect URLs.
5. Deploy!
