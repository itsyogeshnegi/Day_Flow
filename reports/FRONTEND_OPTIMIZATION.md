# Frontend & React Performance Optimization Report

**Date:** 2026-11-30  
**Scope:** Dashboard Layout, Pages, Modals, Data Fetching, Code Splitting, Debouncing, and Skeleton UI.

---

## 1. Optimizations Implemented

1. **Lazy Loading & Code Splitting (`next/dynamic`)**:
   - **Dashboard Layout (`web/src/app/(dashboard)/layout.tsx`):** Dynamically loaded `CommandPalette` and `QuickAddTaskDialog` (`ssr: false`) so global modal code isn't evaluated until needed.
   - **Analytics Dashboard (`web/src/features/analytics/components/AnalyticsDashboard.tsx`):** Split `TaskAnalytics`, `HabitAnalytics`, `FocusAnalytics`, `ProductivityTrends`, and `ReportsSection` into dynamic imports with `<Skeleton />` loading fallbacks. Also prevented `useAnalyticsReports` from firing unnecessarily when viewing non-report sub-tabs (`enabled` flag in `useAnalytics.ts`).
   - **Calendar (`web/src/app/(dashboard)/calendar/page.tsx`):** Dynamically loaded `WeekView`, `DayView`, `EventDialog`, `EventDetailDialog`, `EventDeleteDialog`, and `TaskDialog` (`ssr: false`).
   - **Tasks (`web/src/app/(dashboard)/tasks/page.tsx`):** Dynamically loaded `TaskKanban`, `TaskDialog`, and `TaskDeleteDialog`.
   - **Notes (`web/src/app/(dashboard)/notes/page.tsx`):** Dynamically loaded `NoteFormModal`, `NoteDetailView`, `QuestionFormModal`, `QuestionDetailModal`, and `RevisionQueue`.
   - **Habits (`web/src/app/(dashboard)/habits/page.tsx`):** Dynamically loaded `HabitDialog`, `HabitDetailDialog`, and `HabitDeleteDialog`.
   - **Subscriptions & Cards (`SubscriptionsDashboard.tsx`, `CardsDashboard.tsx`):** Dynamically loaded `SubscriptionDialog` and `CardDialog`.

2. **Search Debouncing (`web/src/hooks/useDebouncedValue.ts`)**:
   - Added shared 300ms `useDebouncedValue` hook and integrated it into:
     - `web/src/app/(dashboard)/habits/page.tsx`
     - `web/src/app/(dashboard)/notes/page.tsx`
     - `web/src/features/subscriptions/components/SubscriptionsDashboard.tsx`
     - `web/src/features/cards/components/CardsDashboard.tsx`
   - Eliminated per-keystroke API bursts on all searchable dashboard pages.

3. **Eliminated Duplicate / Uncached Fetching on `/today` (`web/src/app/(dashboard)/today/page.tsx`)**:
   - Replaced raw `useEffect(fetch)` calls for `/api/v1/events` and `/api/v1/analytics/summary` with TanStack Query (`useQuery` with `staleTime: 60_000`), giving instant cached route transitions and request deduplication.
   - Increased Analytics React Query `staleTime` from `15s` to `60s` (`useAnalytics.ts`) and memoized `filterParams`, `noteFilters`, `questionFilters`, and callback props (`useMemo` / `useCallback`) to reduce child re-renders.

4. **Loading Skeleton UI (`web/src/app/(dashboard)/loading.tsx`)**:
   - Added a unified Dashboard `loading.tsx` skeleton boundary matching the KPI + Grid layout to prevent blank flashes and minimize CLS on route transitions.

---

## 2. Measured Bundle Impact (`next build`)

| Route | Before Page JS | After Page JS | Change |
|---|---|---|---|
| `/cards` | `5.8 kB` | **`3.98 kB`** | **-31.4%** |
| `/subscriptions` | `6.47 kB` | **`4.35 kB`** | **-32.8%** |
| `/settings` | `6.74 kB` | `6.74 kB` | Unchanged |
| `/analytics` | `120 kB` | `122 kB` | Heavy tab panels (`TaskAnalytics`, `HabitAnalytics`, `FocusAnalytics`, `ReportsSection`) split at runtime; `Overview` renders `ProductivityTrends` (Recharts). |

> **Honest Note:** Recharts (~100 kB) remains part of `/analytics` because `ProductivityTrends` is displayed directly on the initial `Executive Overview` tab. Moving `ProductivityTrends` behind its own tab or replacing with lightweight SVG sparklines on the Overview tab would drop initial `/analytics` JS by ~90 kB.

---

## 3. Remaining Frontend Recommendations

- Replace `ProductivityTrends` Recharts bundle on the `overview` tab with lightweight SVG charts or defer it below the fold with IntersectionObserver if sub-150 kB First Load JS on `/analytics` is strictly required.
- Migrate read-only dashboard outer shells to React Server Components once session-based server prefetching (`HydrationBoundary`) is prioritized.
