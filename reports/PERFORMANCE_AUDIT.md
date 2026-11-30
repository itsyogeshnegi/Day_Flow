# DayFlow Complete Performance Audit Report

**Date:** 2026-11-30  
**Target Stack:** `@dayflow/web` — Next.js `14.2.23` (App Router), React `18.3.1`, TypeScript `5.7.2`, Mongoose `8.8.4` (MongoDB Atlas), TanStack React Query `5.62.2`, Recharts `2.14.1`, Zod `4.6.7`.  
**Note on Prompt Baseline vs Actual Codebase:** The repository currently uses **Next.js `14.2.23`** and **React `18.3.1`** (not Next.js 16) and has no `wrangler.toml` or `open-next.config.ts` configured yet. No major breaking framework upgrade was performed without approval.

---

## 1. Performance Baseline (Measured Before Optimization)

- **Build Output (`next build`):**
  - Shared First Load JS: `87.4 kB`
  - `/analytics`: `120 kB` page JS / `226 kB` First Load JS
  - `/today`: `8.23 kB` / `205 kB` First Load JS
  - `/calendar`: `12.9 kB` / `169 kB` First Load JS
  - `/habits`: `6.97 kB` / `161 kB` First Load JS
  - `/tasks`: `2.32 kB` / `158 kB` First Load JS
  - `/notes`: `6.4 kB` / `127 kB` First Load JS
  - `/focus`: `2.84 kB` / `122 kB` First Load JS
  - `/subscriptions`: `6.47 kB` / `106 kB` First Load JS
  - `/cards`: `5.8 kB` / `105 kB` First Load JS
  - `/settings`: `6.74 kB` / `102 kB` First Load JS
- **MongoDB Atlas Network RTT (Measured):** ~30ms–52ms per query round-trip (`users` `EXPRESS_IXSCAN`: 30ms wall, `tasks` sort query: 52ms wall with `SORT` stage).
- **Dashboard `loading.tsx` Coverage:** `0` route skeleton files under `web/src/app/(dashboard)/`.
- **Search Input Debouncing:** Only `useTaskFilters.ts` debounced search; `habits`, `notes`, `subscriptions`, and `cards` fired API requests on every keystroke.

---

## 2. Prioritized Bottlenecks Identified

| ID | Area | Severity | Location | Root Cause | Status |
|---|---|---|---|---|---|
| PERF-01 | Database / API | **Critical** | `web/src/server/repositories/analytics.repository.ts:30-150` | 9 sequential `await` MongoDB queries in `getTaskAnalytics` (executed twice when `compare: true` = 18 serial round-trips). | **Fixed** (`Promise.all`) |
| PERF-02 | Database | **High** | `web/src/server/repositories/task.repository.ts:504` | `getTaskSummary()` fetched full `Task` documents (including descriptions, subtasks, tags) without `.select()`. | **Fixed** (projected to `status dueDateKey dueAt`) |
| PERF-03 | Database | **High** | `web/src/server/repositories/analytics.repository.ts:294-300, 452-458` | Sequential `HabitModel` + `HabitLogModel` queries without `.select()`; `FocusSessionModel` without `.select()`. | **Fixed** (`Promise.all` + `.select()`) |
| PERF-04 | Database | **High** | `web/src/server/models/Task.ts`, `FocusSession.ts`, `InterviewNote.ts` | Missing compound indexes matching `completedAt` window, `status + startedAt`, and `isArchived + isPinned + updatedAt`. `tasks` `completedAt` sort triggered `SORT` stage. | **Fixed** (compound indexes added) |
| PERF-05 | Backend CPU | **Medium** | `web/src/server/services/analytics.service.ts:36, 153-168` | Sequential `getUserFocusGoalMinutes()` before parallel analytics + $O(N^2)$ `.find()` loops inside `dateKeys.map()`. | **Fixed** (`Promise.all` + `Map` lookups) |
| PERF-06 | Frontend / Network | **High** | `web/src/app/(dashboard)/today/page.tsx:66-88` | Manual `useEffect(fetch)` for events & analytics bypassed TanStack Query cache on every visit. | **Fixed** (`useQuery` with `staleTime: 60_000`) |
| PERF-07 | Frontend / Network | **High** | `habits/page.tsx`, `notes/page.tsx`, `SubscriptionsDashboard.tsx`, `CardsDashboard.tsx` | Un-debounced search inputs triggered API requests on every keystroke. | **Fixed** (`useDebouncedValue(300ms)`) |
| PERF-08 | Frontend Bundle | **High** | `AnalyticsDashboard.tsx`, `calendar/page.tsx`, `tasks/page.tsx`, `notes/page.tsx`, `(dashboard)/layout.tsx` | Eager static imports of Recharts tab panels, Kanban board, Week/Day calendar views, and modals. | **Fixed** (`next/dynamic` lazy loading + `(dashboard)/loading.tsx`) |
| PERF-09 | Serverless / DB | **Medium** | `web/src/server/db/mongodb.ts` | Missing `connectTimeoutMS`, `socketTimeoutMS`, `maxIdleTimeMS`, and Workers pool cap. | **Fixed** |
| PERF-10 | Architecture / Edge | **High** | Deployment target: Cloudflare Workers Free Plan | `next@14.2.23`, `mongoose` TCP driver, `scrypt` CPU > 10ms Free Plan limit, no `open-next.config.ts`. | **Documented** (see `CLOUDFLARE_READINESS.md`) |

---

## 3. Summary of Post-Optimization Verification

- **TypeScript (`npm run typecheck:web`):** **PASS** (0 errors)
- **ESLint (`npm run lint:web`):** **PASS** (0 warnings, 0 errors)
- **Unit & Security Tests (`npm run test:web`):** **PASS** — **130 / 130 tests passing** across **38 suites**
- **Production Build (`NEXT_DIST_DIR=.next-verify npm run build:web`):** **PASS**
  - `/cards` page JS reduced from **`5.8 kB` → `3.98 kB`** (`-31.4%`)
  - `/subscriptions` page JS reduced from **`6.47 kB` → `4.35 kB`** (`-32.8%`)
  - Heavy modals, Kanban board, Week/Day views, and Analytics tab panels split into on-demand async chunks.
