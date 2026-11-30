# DayFlow — Premium Personal Productivity Management System

> Architected and engineered for high-performing software engineers, architects, and technical leaders who need a fast, refined command center for tasks, deep work sessions, habits, calendars, and technical interview preparation.

---

## 1. Project Overview

**DayFlow** is a unified personal productivity platform across **Web (Next.js App Router)**, **Android**, and **iOS (React Native Expo)**. It delivers a fast, minimal, high-craft user experience inspired by Linear, Things 3, and Notion, backed by a production-ready REST API and resilient MongoDB Atlas persistence layer.

### Key Capabilities
- **Today's Command Center**: At-a-glance daily progress meter, priority task deliverables, real-time Pomodoro timer widget, upcoming calendar events, and compounding habit streaks.
- **Task Management**: Dual-mode (List and Kanban Board), priority matrix (urgent, high, medium, low), category classification (work, study, health, personal, finance), search, and date-based filtering.
- **Habits & Disciplines Tracker**: Compounding streak counters (current and best), 7-day pattern visualization, and instant completion logging.
- **Deep Focus Suite**: Full-screen Pomodoro interval timer with cyclical modes (Deep Focus 25m, Short Break 5m, Long Break 15m), active task linkage, and session history tracking.
- **Calendar & Timeline**: Month and Day views, multi-offset reminder schedules, and unified view of scheduled tasks and events.
- **Technical & Interview Knowledge Base**: Markdown-enabled technical documentation for System Design, Algorithms (DSA), Behavioral, and Engineering Architecture patterns with pinning and tagging.
- **Productivity Analytics & Telemetry**: 7-day activity velocity, priority distribution charts, and functional time allocations powered by Recharts.
- **Production React Native Mobile App**: Expo SDK 52 mobile app featuring complete 5-tab navigation, server-authoritative Pomodoro recovery, offline token caching, and native notifications.
- **Enterprise-Grade Security & Monitoring**: Sliding window rate limiting, zero-credential `/api/health` monitoring, CSV injection sanitization, and automated GitHub Actions CI/CD.

---

## 2. Technical Documentation Suite

Comprehensive system architecture and operational guides are documented in the [`docs/`](file:///c:/Users/Lenovo/OneDrive/Desktop/DayFlow/docs) directory:

1. [System Architecture & Topology](file:///c:/Users/Lenovo/OneDrive/Desktop/DayFlow/docs/architecture.md)
2. [REST API Reference (v1)](file:///c:/Users/Lenovo/OneDrive/Desktop/DayFlow/docs/api-reference.md)
3. [Database Architecture & Indexing Strategy](file:///c:/Users/Lenovo/OneDrive/Desktop/DayFlow/docs/database.md)
4. [Security Architecture & Hardening Guide](file:///c:/Users/Lenovo/OneDrive/Desktop/DayFlow/docs/security.md)
5. [Web Application Deployment Guide (Vercel)](file:///c:/Users/Lenovo/OneDrive/Desktop/DayFlow/docs/deployment-web.md)
6. [Android Mobile Deployment Guide (EAS & Google Play)](file:///c:/Users/Lenovo/OneDrive/Desktop/DayFlow/docs/deployment-android.md)
7. [iOS Mobile Deployment Guide (EAS & App Store)](file:///c:/Users/Lenovo/OneDrive/Desktop/DayFlow/docs/deployment-ios.md)
8. [Database Backup, Disaster Recovery & High Availability](file:///c:/Users/Lenovo/OneDrive/Desktop/DayFlow/docs/backup-recovery.md)
9. [Production Release Readiness Checklist](file:///c:/Users/Lenovo/OneDrive/Desktop/DayFlow/docs/release-checklist.md)

---

## 2. Technology Stack

### Web Frontend & Backend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript (Strict Mode)
- **Styling**: Tailwind CSS, CSS variables design tokens (Light & Dark mode)
- **UI Architecture**: shadcn/ui patterns, Lucide React icons
- **State & Data Fetching**: TanStack React Query v5, Zustand, React Hook Form, Zod
- **Data Visualizations**: Recharts
- **Database & ODM**: MongoDB Atlas, Mongoose
- **Authentication**: Clerk (`@clerk/nextjs`) with graceful offline/development fallback

### Mobile Application
- **Framework**: React Native, Expo SDK 52 (Expo Router v4)
- **Language**: TypeScript (Strict Mode)
- **State & Data Fetching**: TanStack React Query v5, Zustand
- **Secure Storage**: Expo SecureStore
- **Notifications**: Expo Notifications
- **Authentication**: Clerk Expo (`@clerk/clerk-expo`)

---

## 3. Monorepo Architecture & Folder Structure

DayFlow uses **NPM Workspaces** exclusively. All dependencies are managed from the root without external package manager wrappers.

```
DayFlow/
│
├── web/                           # Next.js App Router (Frontend + API Backend)
│   ├── public/                    # Static web assets
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/            # Sign-in and sign-up routes
│   │   │   ├── (dashboard)/       # Core productivity views
│   │   │   │   ├── today/         # Command center
│   │   │   │   ├── tasks/         # Task management (List & Board)
│   │   │   │   ├── calendar/      # Schedule & event timeline
│   │   │   │   ├── habits/        # Habit tracker & streaks
│   │   │   │   ├── focus/         # Full Pomodoro focus suite
│   │   │   │   ├── notes/         # Technical interview knowledge base
│   │   │   │   ├── analytics/     # Telemetry & Recharts visualizer
│   │   │   │   └── settings/      # Configuration & data export
│   │   │   ├── api/
│   │   │   │   └── v1/            # Next.js Route Handlers (REST API)
│   │   │   ├── layout.tsx         # Root layout with Theme & Query providers
│   │   │   └── globals.css        # Complete design system CSS variables
│   │   │
│   │   ├── components/
│   │   │   ├── ui/                # Button, Badge, Card, Dialog, Input, Tabs
│   │   │   ├── layout/            # Sidebar, Header, ThemeProvider, QueryProvider
│   │   │   └── dashboard/         # QuickAddTaskDialog & shared widgets
│   │   │
│   │   ├── server/
│   │   │   ├── db/                # Cached Mongoose connection & connection pool
│   │   │   ├── models/            # Mongoose schemas (Task, Habit, Focus, etc.)
│   │   │   ├── repositories/      # Data access layer with Atlas + memory fallback
│   │   │   ├── services/          # Pure business logic layer
│   │   │   └── validators/        # Zod validation schemas
│   │   │
│   │   ├── lib/                   # Utility functions & auth session helpers
│   │   └── types/                 # Shared domain TypeScript contracts
│   │
│   ├── package.json               # @dayflow/web
│   ├── next.config.js
│   ├── tailwind.config.ts
│   └── tsconfig.json
│
├── app/                           # React Native Expo Mobile App
│   ├── assets/                    # Icons, splash screens, adaptive icons
│   ├── app/                       # Expo Router file-based screens
│   │   ├── (auth)/                # Mobile sign-in & onboarding
│   │   ├── (tabs)/                # 5-tab navigation bar
│   │   │   ├── index.tsx          # Today screen
│   │   │   ├── tasks.tsx          # Mobile task deliverables CRUD
│   │   │   ├── calendar.tsx       # Mobile calendar timeline
│   │   │   ├── focus.tsx          # Mobile circular Pomodoro timer
│   │   │   └── more.tsx           # Hub for Habits, Notes, Settings
│   │   ├── habits/index.tsx       # Dedicated habits screen
│   │   ├── notes/index.tsx        # Dedicated interview notes viewer
│   │   └── _layout.tsx            # Root mobile navigation stack
│   ├── src/
│   │   ├── components/            # Native Card, Button, Badge primitives
│   │   ├── services/
│   │   │   ├── api/               # Unified REST client with SecureStore token
│   │   │   └── notifications/     # Expo notification scheduler
│   │   ├── theme/                 # Dark & Light token palette
│   │   └── types/                 # Mobile domain contracts
│   ├── app.json                   # Expo application manifest
│   ├── package.json               # @dayflow/app
│   └── tsconfig.json
│
├── package.json                   # Root NPM workspace configuration
├── package-lock.json              # Monorepo dependency lockfile
├── .gitignore
├── .editorconfig
├── .env.example                   # Environment configuration template
└── README.md                      # Master engineering documentation
```

---

## 4. Getting Started & Installation

### Prerequisites
- Node.js 18.x, 20.x, or 22+
- NPM 10+ or 11+

### 1. Clone & Install Dependencies
From the root of the project:
```bash
npm install
```
This installs and links all dependencies across `@dayflow/web` and `@dayflow/app` workspaces.

### 2. Environment Configuration
Copy `.env.example` to `.env` in the root (or `web/.env.local`):
```bash
cp .env.example .env.local
```

Populate the keys:
```env
# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/today
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/today

# MongoDB Atlas
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/dayflow?retryWrites=true&w=majority

# Mobile Configuration
EXPO_PUBLIC_API_URL=http://localhost:3000/api/v1
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
```

> **Note on Resilient Offline / Demo Mode:**
> If `MONGODB_URI` or `CLERK_SECRET_KEY` are not yet populated, DayFlow automatically starts with high-craft demo seed records and in-memory repository fallbacks. You can test and inspect every single screen, API endpoint, and UI interaction without getting blocked! When valid MongoDB Atlas credentials are added, the Mongoose driver seamlessly engages and persists to your database.

---

## 5. Development Commands

Run all commands directly from the monorepo root:

| Command | Action |
|---|---|
| `npm run dev:web` | Starts Next.js development server at `http://localhost:3000` |
| `npm run dev:app` | Starts Expo development server for mobile testing |
| `npm run build:web` | Compiles and builds production web application |
| `npm run lint:web` | Runs ESLint analysis on web application |
| `npm run lint:app` | Runs ESLint analysis on mobile application |
| `npm run typecheck:web` | Validates TypeScript types across web codebase |
| `npm run typecheck:app` | Validates TypeScript types across mobile codebase |
| `npm run test:web` | Runs automated test suite (validation, service, security, pagination) |

---

## 6. REST API Documentation (`/api/v1`)

All endpoints are hosted within the Next.js Route Handlers backend and secured with session verification:

### Current User
- `GET /api/v1/me` — Fetches authenticated user profile, timezone (`Asia/Kolkata`), and theme.

### Tasks (Phase 3 Complete Task Management Engine)
- `GET /api/v1/tasks` — List tasks with server-side pagination, search, sorting, and view presets.
  - Query parameters:
    - `view`: `all` | `today` | `upcoming` | `overdue` | `in_progress` | `completed`
    - `search`: string (matches title, description, or tags)
    - `status`: `all` | `todo` | `in_progress` | `completed` | `cancelled`
    - `priority`: `all` | `low` | `medium` | `high` | `urgent`
    - `category`: string (e.g. `work`, `personal`, `study`, `health`, `finance`, `other`)
    - `tag`: string
    - `from` / `to`: `YYYY-MM-DD` date range filter
    - `sortBy`: `createdAt` | `dueAt` | `priority` | `title` | `updatedAt`
    - `sortOrder`: `asc` | `desc`
    - `page`: integer (default: `1`)
    - `limit`: integer (default: `20`, max: `100`)
    - `timezone`: string (default: `Asia/Kolkata`)
  - Response metadata: `{ page, limit, total, totalPages }`
- `POST /api/v1/tasks` — Create a new deliverable (Zod validated).
  - Body: `{ title, description?, priority?, status?, category?, tags?, dueDateKey?, dueAt?, scheduledStartAt?, scheduledEndAt?, subtasks? }`
- `GET /api/v1/tasks/[id]` — Retrieve a single task by ID (enforces user ownership).
- `PATCH /api/v1/tasks/[id]` — Safely update supported fields. Prevents ownership or operator tampering.
- `DELETE /api/v1/tasks/[id]` — Permanently delete user's task.
- `POST /api/v1/tasks/[id]/complete` — Mark task completed. Sets `completedAt` timestamp idempotently.
- `POST /api/v1/tasks/[id]/reopen` — Reopen completed task. Sets status back to `todo` and clears `completedAt`.
- `PATCH /api/v1/tasks/[id]/subtasks/[subtaskId]` — Update subtask `title` or `isCompleted` state.
- `GET /api/v1/tasks/summary` — Fetch real-time aggregate statistics.
  - Returns: `{ totalActive, totalCompleted, pendingTasks, inProgressTasks, overdueTasks, todayTasks, todayCompleted, completionPercentage }`
  - Excludes cancelled/completed tasks from active pending counts; timezone-aware calculation.

### Calendar & Reminders (Phase 4 Unified Scheduling System)
- `GET /api/v1/calendar` — Unified calendar feed merging events and scheduled tasks chronologically.
  - Query parameters:
    - `from`: `YYYY-MM-DD` (required, window start)
    - `to`: `YYYY-MM-DD` (required, window end)
    - `timezone`: string (default: `Asia/Kolkata`)
    - `includeTasks`: boolean (default: `true`)
    - `includeEvents`: boolean (default: `true`)
    - `category`: string (optional category filter)
  - Returns: Array of `ICalendarEntry` with normalized date keys, start/end timestamps, priority/color styles, and completion states. Cancelled tasks are automatically excluded.
- `GET /api/v1/events` — Retrieve user's calendar events within optional `start` and `end` bounds.
- `POST /api/v1/events` — Schedule a new timed or all-day calendar event with automated reminder generation.
  - Body: `{ title, description?, allDay?, startDateKey?, endDateKey?, startAt, endAt, location?, category?, color?, reminderOffsetsMinutes? }`
- `GET /api/v1/events/[id]` — Retrieve a single event by ID (enforces user data isolation).
- `PATCH /api/v1/events/[id]` — Update event schedule, color accents, or reminder offsets. Automatically recalculates and synchronizes reminders in MongoDB.
- `DELETE /api/v1/events/[id]` — Permanently delete calendar event and automatically cancel all scheduled reminders.
- `GET /api/v1/reminders` — Retrieve all reminder records for the authenticated user.
- `GET /api/v1/reminders/due` — Retrieve active reminders due for in-app alert or notification delivery (`scheduledAt <= now`).
- `POST /api/v1/reminders/[id]/acknowledge` — Acknowledge a delivered reminder alert.
- `POST /api/v1/reminders/[id]/dismiss` — Dismiss a reminder from the notification center.

### Habits & Streak Engine (Phase 5 Complete Habit Tracking System)
- `GET /api/v1/habits` — List habits with real-time calculated streaks, total completions, and completion rates.
  - Query parameters:
    - `date`: `YYYY-MM-DD` (optional reference date, defaults to today in user timezone)
    - `category`: string (optional category filter)
    - `archived`: `true` | `false` | `all` (default: `false`)
    - `search`: string (matches habit name or description)
    - `sortBy`: `createdAt` | `name` | `streakCurrent` | `totalCompletions`
    - `sortOrder`: `asc` | `desc`
    - `timezone`: string (default: `Asia/Kolkata`)
- `POST /api/v1/habits` — Establish a new habit routine.
  - Body: `{ name, description?, category?, icon?, color?, schedule: { type: "daily" | "selected_days", daysOfWeek: number[] }, startDateKey, endDateKey?, reminderEnabled?, reminderTimeLocal? }`
- `GET /api/v1/habits/[id]` — Retrieve a single habit by ID with calculated streak metrics and today's status.
- `PATCH /api/v1/habits/[id]` — Update habit schedules, reminder preferences, or color/icon accents.
- `DELETE /api/v1/habits/[id]` — Permanently delete habit, historical check-in logs, and scheduled reminders.
- `POST /api/v1/habits/[id]/archive` — Archive habit while preserving historical completion logs and streak calculations.
- `POST /api/v1/habits/[id]/restore` — Restore archived habit to active routine list.
- `GET /api/v1/habits/today` — Retrieve today's scheduled habit checklist with completion states, total scheduled, completed, and pending counts.
- `GET /api/v1/habits/[id]/logs` — Fetch completion history logs with optional `dateKey`, `from`, and `to` date filters.
- `POST /api/v1/habits/[id]/logs` — Record daily check-in (`status: "completed" | "skipped"`). Idempotent upsert enforcing compound unique index `{ userId, habitId, dateKey }`.
- `DELETE /api/v1/habits/[id]/logs/[dateKey]` — Undo check-in for a specific dateKey, reverting status to pending and recalculating streaks.
- `GET /api/v1/habits/[id]/stats` — Retrieve habit performance metrics (current streak, longest streak, completed days, skipped days, missed days, completion percentage, last completed date).
- `GET /api/v1/habits/summary` — Global summary of active/archived habits, today's completion progress, and top streak overall.

### Deep Focus & Pomodoro Suite (Phase 6 Complete Focus Session Engine)
- **Timestamp-Driven Timer Engine**: State-of-the-art server-authoritative timestamps (`startedAt`, `currentRunStartedAt`, `endsAt`, `pausedAt`, `completedAt`). Computes `remainingSeconds = max(0, ceil((endsAt - now) / 1000))` dynamically, guaranteeing 0% timer drift across background tabs, browser minimization, or system reboots.
- **Single Active Session Rule**: Strictly enforces at most 1 active (`running` or `paused`) session per user. Attempting to start another session returns `HTTP 409 Conflict`.
- **Automatic Background Reconciliation**: When an active session expires while the browser is closed or inactive (`endsAt <= now`), the engine automatically reconciles it to `completed` with `completedAt = endsAt` and full planned duration upon the next API query.
- **Cycle Progression Engine**: Automates the classic Pomodoro sequence (Focus 25m → Short Break 5m → Focus 25m → ... → Long Break 15m after 4 naturally completed focus sessions). Early-completed or interrupted sessions do not prematurely advance the cycle.
- **API Endpoints**:
  - `GET /api/v1/focus-sessions` — Retrieve filterable focus session history with pagination (`mode`, `status`, `taskId`, `startDate`, `endDate`, `page`, `limit`).
  - `POST /api/v1/focus-sessions` — Start a new session. Validates task ownership and creates active timer record (`mode`, `durationMinutes`, `plannedDurationSeconds`, `taskId`, `notes`).
  - `GET /api/v1/focus-sessions/active` — Retrieve current active/paused session with live cycle status and recommended next mode. Automatically reconciles expired background timers.
  - `POST /api/v1/focus-sessions/[id]/pause` — Freeze remaining duration, set `pausedAt`, and clear active `endsAt`.
  - `POST /api/v1/focus-sessions/[id]/resume` — Recalculate authoritative `endsAt` based on preserved remaining seconds and resume countdown.
  - `POST /api/v1/focus-sessions/[id]/complete` — Naturally complete session or finish early, recording actual elapsed time and updating cycle/stats.
  - `POST /api/v1/focus-sessions/[id]/interrupt` — Stop session early, recording elapsed duration while marking status `interrupted` (excluded from completed count).
  - `POST /api/v1/focus-sessions/[id]/skip` — Skip break intervals (`short_break` or `long_break`).
  - `GET /api/v1/focus-sessions/stats` — Return real focus analytics: today's focus minutes, completed sessions, interrupted sessions, average completed duration, longest session, task-linked sessions, and 7-day distribution. Breaks are strictly excluded from focus time calculations.
  - `GET /api/v1/focus-sessions/settings` & `PUT /api/v1/focus-sessions/settings` — Get and update user's timer preferences (`focusDuration`, `shortBreakDuration`, `longBreakDuration`, `longBreakInterval`, `autoStartBreaks`, `autoStartFocus`, `soundEnabled`, `notificationEnabled`).

### Technical Notes & Personal Knowledge Management (Phase 7 Complete System)
- `GET /api/v1/notes` — Fetch paginated notes with multi-attribute filtering (`category`, `noteType`, `tag`, `search`, `isPinned`, `isBookmarked`, `isArchived`, `reviewStatus`, `sortBy`, `sortOrder`, `page`, `limit`).
- `POST /api/v1/notes` — Create Markdown note with 17 domain categories, note types (`concept`, `cheatsheet`, `system_design`, `code_snippet`, `summary`), tags, pin, bookmark, and revision schedule.
- `GET /api/v1/notes/[id]` — Retrieve single note with ownership verification.
- `PATCH /api/v1/notes/[id]` — Update note content, description, tags, review status, and metadata.
- `DELETE /api/v1/notes/[id]` — Permanently delete note.
- `POST /api/v1/notes/[id]/pin` — Toggle pin status (pinned notes float to the top).
- `POST /api/v1/notes/[id]/bookmark` — Toggle bookmark status for fast reference.
- `POST /api/v1/notes/[id]/archive` & `POST /api/v1/notes/[id]/restore` — Soft archival and restoration.
- `GET /api/v1/notes/[id]/export` — Export single note as Markdown (`.md` with YAML frontmatter) or plain text (`.txt`).

### Technical Interview Question Bank (Phase 7)
- `GET /api/v1/interview-questions` — List questions filtered by `technology`, `topic`, `difficulty` (`beginner`, `intermediate`, `advanced`), `reviewStatus`, `isBookmarked`, `search`, and pagination.
- `POST /api/v1/interview-questions` — Create interview question with prompt, Markdown explanation, code example, tags, and difficulty.
- `GET /api/v1/interview-questions/[id]` — Retrieve full question details.
- `PATCH /api/v1/interview-questions/[id]` — Update question, explanation, code example, and difficulty.
- `DELETE /api/v1/interview-questions/[id]` — Permanently delete question.
- `POST /api/v1/interview-questions/[id]/bookmark` — Toggle bookmark flag.
- `POST /api/v1/interview-questions/[id]/review` — Record review attempt and update spaced repetition schedule (`mastered` +14d, `learning` +3d, `needs_revision` +1d).

### Revision Management & Spaced Repetition (Phase 7)
- `GET /api/v1/revisions` — Unified chronological revision queue combining both technical notes and interview questions (`dueOnly`, `reviewStatus`, `page`, `limit`).
- `GET /api/v1/revisions/summary` — Aggregate revision metrics: `totalNotes`, `totalQuestions`, `dueForRevision`, `masteredCount`, `learningCount`, `needsRevisionCount`.

### Productivity Analytics & Reporting System (Phase 8 Complete Engine)
- **Zero Mock Data Principle**: All metrics, velocity graphs, streak summaries, and executive reports are computed dynamically from real MongoDB collections (`tasks`, `habits`, `habitlogs`, `focussessions`, `interviewnotes`).
- **Mathematically Transparent Productivity Score**:
  $$\text{Score} = (\text{Task Completion Rate} \times 0.40) + (\text{Habit Consistency Rate} \times 0.30) + (\text{Focus Target Rate} \times 0.30)$$
  - Dynamically re-normalizes weights when specific activity modules are unused (e.g., if a user has no habits, remaining weights rebalance proportionally to 100%).
  - Configurable daily focus goal (default 100 minutes) stored in user preferences.
- **Contextual Period Comparison Engine**:
  - Compares current period against an equivalent preceding period (`today`, `last_7_days`, `last_30_days`, `this_week`, `last_week`, `this_month`, `last_month`, `custom`).
  - Computes exact percentage delta: $\frac{\text{Current} - \text{Previous}}{\text{Previous}} \times 100$.
  - Contextual directional semantics: increments in tasks completed or focus time are marked `improved`, whereas increments in overdue tasks are marked `declined`.
- **Deep Work Focus Invariants**:
  - Only sessions with `mode === "focus"` are counted towards deep work. Breaks (`short_break`, `long_break`) and skipped sessions are strictly excluded.
  - Paused time is subtracted; only actual active elapsed seconds (`actualDurationSeconds`) are credited.
- **Executive Data-Grounded Reports**:
  - Formulates structured performance observations, key strengths, improvement areas, and actionable recommendations derived strictly from real user activity logs.
- **Secure RFC 4180 CSV Export**:
  - One-click exports for `tasks`, `habits`, `focus`, `daily_activity`, and `combined_summary`.
  - Neutralizes CSV formula injection attacks by prepending `'` to fields starting with `=`, `+`, `-`, `@`, `\t`, or `\r`.
- **API Endpoints**:
  - `GET /api/v1/analytics/summary` — Complete dashboard payload including productivity score, period comparison, and sub-module summaries.
  - `GET /api/v1/analytics/tasks` — Task velocity, completion rate, overdue tasks, and priority/category distributions.
  - `GET /api/v1/analytics/habits` — Habit consistency rate, scheduled vs completed days, top streaks, and habits needing improvement.
  - `GET /api/v1/analytics/focus` — Deep work minutes, completed vs interrupted sessions, daily trend, task and mode allocations.
  - `GET /api/v1/analytics/trends` — Multi-metric daily correlation timeline across tasks, focus minutes, and habit consistency.
  - `GET /api/v1/analytics/comparison` — Detailed period-over-period delta with directional indicators.
  - `GET /api/v1/analytics/reports` — Executive report with data-backed observations, strengths, and recommendations.
  - `GET /api/v1/analytics/export` — Streamed CSV export with formula injection security (`type`, `period`, `startDate`, `endDate`, `timezone`).

### React Native Expo Mobile Application (Phase 9 Complete Mobile System)
- **Universal Multi-Platform Client**: Built with React Native 0.76.7 and Expo SDK 52 (Expo Router v4), sharing 100% of the backend REST endpoints and domain schemas without duplication.
- **Hardware-Backed Session Security**: Leverages `expo-secure-store` with Clerk Expo (`@clerk/clerk-expo`) to securely cache JWT tokens across device restarts and provide seamless biometric/instant login.
- **5-Tab Ergonomic Navigation**:
  - `Today`: Command center displaying real-time productivity meters, priority task deliverables, habit streak counters, and upcoming calendar appointments.
  - `Tasks`: Dual-mode task management with priority badges, status toggles, category filtering, search, and optimistic TanStack Query cache updates.
  - `Calendar`: Month and agenda timelines with native reminder scheduling and date selection.
  - `Focus`: Server-authoritative circular Pomodoro timer with AppState background listener that detects device sleep/app backgrounding and reconciles remaining time with 0ms drift.
  - `More`: Ecosystem launcher for Habits, Interview Notes & Question Bank, Analytics, and Profile Settings.
- **Interview Knowledge & Spaced Repetition**: Dedicated mobile question viewer with tap-to-reveal answers, syntax-highlighted code blocks, and 1–5 confidence rating that schedules next revision dates using spaced repetition algorithms.
- **Native Notifications**: Integration with `expo-notifications` configuring Android notification channels (`dayflow-reminders`) and scheduling local notification triggers for upcoming calendar events and habit routines.

### Production Release, Security & Health (Phase 10 Enterprise Engineering)
- **Zero-Credential Health Endpoint**: `/api/health` reports uptime, service latency, version, and MongoDB connection states without exposing internal credentials, URIs, or stack traces.
- **Sliding Window Rate Limiting**: In-memory sliding window algorithm protecting sensitive endpoints (`/api/v1/analytics/export`, `/api/v1/tasks` batch creation) against abuse and DoS.
- **Automated Monorepo Quality Pipeline**: GitHub Actions CI workflow executing typecheck, lint, 120+ unit/integration tests, and production Next.js builds on every push and pull request.
- **120+ Automated Unit & Integration Tests**: 35 comprehensive test suites covering validation schemas, streak calculation rules, focus reconciliation, CSV formula injection neutralization, XSS sanitization, and multi-tenant isolation.

---

## 7. Security & Engineering Standards

- **Server-Side Session Verification**: Client-provided user identities are never trusted. The user identity is extracted server-side via Clerk session authentication.
- **Resource Ownership Authorization**: Every repository query strictly isolates records by `userId`.
- **Strict TypeScript**: No implicit `any`, comprehensive domain interfaces in `types/index.ts`.
- **Database Indexing**: Compound indexes on `{ userId: 1, status: 1, dueAt: 1 }` and unique compound index on `{ userId: 1, habitId: 1, dateKey: 1 }`.
- **Dual Platform Parity**: Mobile app utilizes the exact same API contracts and date representations (UTC ISO strings).

---

## 8. License

Proprietary — Developed for high-performance personal engineering productivity.
#   D a y _ F l o w  
 