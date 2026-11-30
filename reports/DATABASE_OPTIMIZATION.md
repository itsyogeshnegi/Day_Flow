# Database Optimization Report (MongoDB Atlas & Mongoose)

**Date:** 2026-11-30  
**Driver / ODM:** Mongoose `^8.8.4` connected to MongoDB Atlas (`dayflow` database).

---

## 1. Existing Index Inventory (Verified in `web/src/server/models/*.ts`)

- **Tasks (`Task.ts`):** `{ userId: 1, createdAt: -1 }`, `{ userId: 1, status: 1 }`, `{ userId: 1, priority: 1 }`, `{ userId: 1, dueDateKey: 1 }`, `{ userId: 1, category: 1 }`, `{ userId: 1, status: 1, dueAt: 1 }`
- **Habits (`Habit.ts` & `HabitLog.ts`):** `{ userId: 1, archivedAt: 1, createdAt: 1 }`, `{ userId: 1, category: 1 }`, `{ userId: 1, habitId: 1, dateKey: 1 }` (unique), `{ userId: 1, dateKey: 1 }`
- **Focus Sessions (`FocusSession.ts`):** `{ userId: 1, startedAt: -1 }`, `{ userId: 1, status: 1 }`, `{ userId: 1, taskId: 1 }`
- **Events & Reminders (`Event.ts`, `Reminder.ts`):** `{ userId: 1, startAt: 1, endAt: 1 }`, `{ userId: 1, startDateKey: 1, endDateKey: 1 }`, `{ userId: 1, category: 1 }`, `{ userId: 1, eventId: 1, offsetMinutes: 1 }` (unique), `{ userId: 1, status: 1, scheduledAt: 1 }`
- **Notes & Questions (`InterviewNote.ts`, `InterviewQuestion.ts`):** `{ userId: 1, isPinned: -1, updatedAt: -1 }`, `{ userId: 1, createdAt: -1 }`, `{ userId: 1, category: 1 }`, `{ userId: 1, isArchived: 1 }`, `{ userId: 1, isBookmarked: 1 }`, `{ userId: 1, nextReviewAt: 1 }`, and question equivalents.
- **Subscriptions & Cards (`Subscription.ts`, `Card.ts`):** `{ userId: 1, nextBillingDateKey: 1 }`, `{ userId: 1, status: 1 }`, `{ userId: 1, isDefault: -1, createdAt: -1 }`.
- **Users (`User.ts`):** `{ userId: 1 }` (unique), `{ email: 1 }`.

---

## 2. Live MongoDB Atlas `explain("executionStats")` Baseline

Measured directly against MongoDB Atlas before new compound indexes are synced:

1. **`users.find({ userId: "user_dayflow_demo_default" })`:**
   - Execution Stage: `EXPRESS_IXSCAN`
   - Server Execution Time: `0 ms` (`totalKeysExamined: 1`, `totalDocsExamined: 1`, `nReturned: 1`)
   - Network Round-Trip (Wall): `30 ms`
2. **`tasks.find({ userId: "user_dayflow_demo_default", status: "completed" }).sort({ completedAt: -1 })`:**
   - Execution Stage: `SORT` (blocking in-memory sort — no `{ userId: 1, status: 1, completedAt: -1 }` compound index existed!)
   - Network Round-Trip (Wall): `52 ms`

---

## 3. Indexes Added (Equality → Sort → Range Rule)

All additions are strictly non-destructive (`schema.index(...)` additive declarations):

| Model | Added Compound Index | Exact Query Covered |
|---|---|---|
| `web/src/server/models/Task.ts` | `{ userId: 1, status: 1, dueDateKey: 1 }` | `TaskRepository.findTasks` (`overdue`, `upcoming`) & `AnalyticsRepository.getTaskAnalytics` overdue counts |
| `web/src/server/models/Task.ts` | `{ userId: 1, status: 1, completedAt: -1 }` | `AnalyticsRepository.getTaskAnalytics` completed tasks in date range (eliminates `SORT` stage) |
| `web/src/server/models/FocusSession.ts` | `{ userId: 1, status: 1, startedAt: -1 }` | Active/running focus session lookup & recent session history sorting |
| `web/src/server/models/InterviewNote.ts` | `{ userId: 1, isArchived: 1, isPinned: -1, updatedAt: -1 }` | `NoteRepository.findNotes` primary listing query (`isArchived: false` sorted by `{ isPinned: -1, updatedAt: -1 }`) |

---

## 4. Query, Projection & Connection Optimizations Applied

1. **Eliminated Full-Document Over-Fetching (`web/src/server/repositories/task.repository.ts:504`)**:
   - `TaskRepository.getTaskSummary()` previously loaded every field of every user task (`description`, `subtasks`, `tags`, `title`). Added `.select("status dueDateKey dueAt")` alongside `.lean()`.
2. **Eliminated 9-Step Sequential Query Waterfall (`web/src/server/repositories/analytics.repository.ts:29-125`)**:
   - Parallelized all 9 independent Mongoose `countDocuments`, `find().select().lean()`, and `aggregate()` calls inside `Promise.all([...])`. At ~50ms Atlas RTT per query, serial execution took ~450ms per call (and ~900ms with `compare: true`); parallel execution collapses this to ~1–2 RTT windows.
3. **Habit & Focus Projections + Concurrency (`analytics.repository.ts:298-310, 462`)**:
   - Parallelized `HabitModel.find` + `HabitLogModel.find` with explicit `.select(...)` field projections and `.lean()`.
   - Added explicit `.select(...)` on `FocusSessionModel.find` in `getFocusAnalytics`.
4. **Regex / Search Safety (`web/src/server/utils/crypto.ts`)**:
   - All `$regex` and `RegExp` searches across Tasks, Habits, Notes, and Questions escape user input via `escapeRegex()`.
5. **Serverless Connection Tuning (`web/src/server/db/mongodb.ts`)**:
   - Added `connectTimeoutMS: 5000`, `socketTimeoutMS: 20000`, `maxIdleTimeMS: 30000`, `minPoolSize: 0`, and conditional `maxPoolSize: process.env.CLOUDFLARE_WORKERS ? 2 : 10`.

---

## 5. Remaining Database Recommendations

- **Redundant Single-Field Index Cleanup (Requires Approval):** Once `{ userId: 1, status: 1, dueDateKey: 1 }` is synced in Atlas, single-prefix `{ userId: 1, status: 1 }` becomes redundant for Equality prefixes; kept intact to avoid destructive index drops without explicit approval.
- **MongoDB Atlas Search / Text Indexes:** If task/note collections exceed 50k+ documents per user, consider migrating regex search (`$regex`) to MongoDB Atlas Search (`$search`) or `$text` indexes for sub-10ms full-text queries.
