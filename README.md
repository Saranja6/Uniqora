# UNIQORA — Trilingual AI Campus Assistant

**A trilingual (English · தமிழ் · සිංහල) AI campus assistant built for students, lecturers, and administrators at the University of Vavuniya (Pampaimadu, Sri Lanka).**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=flat&logo=vercel)](https://uniqora-six.vercel.app)
[![GitHub](https://img.shields.io/badge/GitHub-Saranja6%2FUniqora-181717?style=flat&logo=github)](https://github.com/Saranja6/Uniqora)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-3FCF8E?style=flat&logo=supabase&logoColor=black)](https://supabase.com)

---

## Overview

**UNIQORA** unifies fragmented academic workflows inside a single, role-aware web portal:

- **17** modular React UI components
- **55** Express REST API endpoints
- **18** normalized PostgreSQL tables (Drizzle ORM)
- **3** supported languages (**English**, **Tamil**, and **Sinhala**) with **Dark** and **High-Contrast Light** themes

---

## Key Features

### Trilingual Academic Workspace
- Instant runtime language switching between **English**, **தமிழ் (Tamil)**, and **සිංහල (Sinhala)**.
- Unified dashboard displaying GPA, enrolled courses, urgent assignment deadlines, daily schedule, upcoming exams, smart lecture hall availability, announcements, study focus timer, and quick search (`Ctrl+K`).

### Authentication, RBAC & Post-Login Admin Approval
- **Student** and **Lecturer** accounts support email/password login and Google Sign-In (Firebase Auth with server-side ID token verification).
- **Administrator** login is strictly email/password only (Google Sign-In is disabled on the Admin tab, and automatic email-to-admin promotion is removed).
- **Post-First-Login Approval Workflow:**
  1. New users register with `approvalStatus: 'pending'`, notifying administrators.
  2. Their first sign-in opens a dedicated trilingual **`PendingApprovalView`** screen with **Check Approval Status** and **Sign Out** buttons.
  3. All academic, dashboard, and admin API endpoints strictly return **`403 Forbidden`** until an admin approves the account.
  4. Once approved, access unlocks permanently with no further approval needed. Rejected accounts are blocked with **`403`**.
- Show/hide password toggles and role-specific email placeholders (`student@vau.ac.lk`, `lecturer@vau.ac.lk`, `admin@campusmate.edu`).

### Smart Assignments (Multi-Format Uploads)
- **Lecturers / Admins** create, edit, and delete assignments and attach prompt briefs (PDF, Word, images, etc.).
- **Students** view assigned work and submit multi-format attachments stored in `assignment_files` (extension allowlist, 3 MB per-file cap, safe `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff` download headers).

### AI Academic Tutor & Document Intelligence
- Context-aware trilingual Q&A grounded in University of Vavuniya campus information via server-side **Gemini AI** proxy routes.
- PDF lecture note parsing with **`unpdf`** generating concise summaries, key takeaways, MCQ quizzes, Q&A, and English/Tamil/Sinhala translations.

### Timetable, Exams, Campus Map & Consultations
- Weekly lecture/lab/tutorial grid, exam schedules, interactive Pampaimadu campus map and directory (`@vis.gl/react-google-maps`), live lecture hall availability, lecturer consultation slot booking, and announcements.

### Role Consoles
- **Lecturer Console:** Manage courses, assignments, student submissions, and consultation slots.
- **Admin Console:** Review and approve/reject pending accounts, manage users, courses, campus directory/halls, AI knowledge base, announcements, and usage analytics.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 7, Vite 8, Tailwind CSS v4, Lucide React, `@vis.gl/react-google-maps` |
| **Backend** | Express.js 4 (`server.ts` / Vercel Serverless `api/index.ts`), Node.js 22.x |
| **Database & ORM** | PostgreSQL (Supabase / Cloud SQL), Drizzle ORM, `pg` |
| **Auth & Security** | Firebase Auth + `firebase-admin`, salted password hashing, HMAC-signed HttpOnly session cookies, CSRF origin validation |
| **AI & Documents** | `@google/genai` (server-side proxy), `unpdf` 3.1.0 |
| **Hosting** | Vercel Serverless Functions + Supabase PostgreSQL |

---

## Architecture & Project Structure

```text
Uniqora/
├── api/
│   └── index.ts                 # Vercel Serverless Express entry point
├── public/                      # Static assets & downloadable project reports
├── supabase/                    # SQL schema helpers
├── src/
│   ├── components/              # 17 modular UI components & role consoles
│   │   ├── AdminConsoleView.tsx
│   │   ├── AiAssistantView.tsx
│   │   ├── AnnouncementsView.tsx
│   │   ├── AssignmentsView.tsx
│   │   ├── AuthView.tsx
│   │   ├── CampusInfoView.tsx
│   │   ├── CommandPalette.tsx
│   │   ├── ConsultationsView.tsx
│   │   ├── DashboardHome.tsx
│   │   ├── DocumentIntelView.tsx
│   │   ├── ExpoTourModal.tsx
│   │   ├── LecturerConsoleView.tsx
│   │   ├── PendingApprovalView.tsx
│   │   ├── ProfileView.tsx
│   │   ├── StudyFocusTimer.tsx
│   │   ├── StudyQuizModal.tsx
│   │   └── TimetableView.tsx
│   ├── db/                      # Drizzle ORM schema (18 tables) & DB pooling
│   ├── i18n/                    # English, Tamil & Sinhala translation bundles
│   ├── lib/                     # Gemini proxy, auth security, Firebase clients
│   ├── middleware/              # requireAuth, requireAuthAllowPending, requireRole
│   ├── routes/                  # api.ts (55 Express REST endpoints)
│   ├── types/                   # Shared TypeScript interfaces
│   ├── utils/                   # Academic logic & unit tests
│   └── App.tsx
├── server.ts                    # Local dev / Express + Vite server
├── vercel.json                  # Vercel build & /api/* routing config
├── .env.example                 # Environment variable template (no secrets)
└── package.json
```

### Database Schema (18 Tables)
`users`, `students`, `lecturers`, `courses`, `assignments`, `assignment_files`, `timetables`, `announcements`, `campus_info`, `consultation_slots`, `consultation_bookings`, `campus_locations`, `uploaded_documents`, `document_questions`, `chatbot_conversations`, `chatbot_messages`, `notifications`, `usage_logs`

---

## Environment Variables

Copy `.env.example` to `.env` for local development (never commit `.env` or real secrets):

| Variable | Required | Description |
| :--- | :---: | :--- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (Supabase Session/Transaction pooler URI) |
| `GEMINI_API_KEY` | Yes | Gemini API key for server-side AI Tutoring & PDF Intelligence |
| `SESSION_SECRET` | Yes | Random 64-char secret used to sign HttpOnly session cookies |
| `APP_URL` | Yes | Hosted application URL (e.g. `https://uniqora-six.vercel.app`) |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Optional | Required only when enabling Firebase Google Sign-In on serverless |
| `VITE_GOOGLE_MAPS_API_KEY` | Optional | Public browser API key for interactive campus map views |
| `DATABASE_SSL` | Optional | Set to `false` only for local PostgreSQL without SSL |

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env

# 3. Push database schema (Drizzle Kit)
npm run db:push

# 4. Run development server (http://localhost:3000)
npm run dev
```

Useful scripts:
```bash
npm run lint     # TypeScript type-check (tsc --noEmit)
npm run build    # Production Vite build
```

---

## Deploying with Supabase + Vercel

1. **Supabase:** Create a project, run `supabase/schema.sql` in the SQL Editor (or run `npm run db:push`), and copy your **Session/Transaction pooler URI**.
2. **Vercel:** Import this GitHub repository, confirm Node.js **22.x**, and configure the required environment variables listed above.
3. **Deploy & Verify:**
   - `GET /api/health` → `{"ok":true,"service":"uniqora-uov"}`
   - `GET /api/health?db=1` → `{"ok":true,"service":"uniqora-uov","db":"connected"}`
4. **Security Note:** On first initialization of an empty database, the app seeds initial academic records. Change all seeded credentials immediately in production and never commit secrets to GitHub.

---

## Security Highlights

- All private API keys and database credentials remain strictly server-side.
- Strict `requireAuth` and `requireRole` middleware protect every non-public endpoint.
- Pending and rejected accounts are blocked from academic, data, and admin APIs with HTTP `403`.
- Cookie-authenticated mutating requests verify origin/header CSRF checks.
- Parameterized Drizzle ORM queries prevent SQL injection.
- File uploads enforce extension allowlists, size limits, and safe download headers.

---

## Author

**Saranja Jeyaradnarajah** (`2022/ICTS/144`)  
Department of Information and Communication Technology  
Faculty of Technological Studies, University of Vavuniya, Sri Lanka

- **GitHub:** [https://github.com/Saranja6/Uniqora](https://github.com/Saranja6/Uniqora)
- **Live App:** [https://uniqora-six.vercel.app](https://uniqora-six.vercel.app)
