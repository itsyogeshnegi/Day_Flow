# DayFlow Database Architecture & Indexing Strategy

## 1. Overview & Data Layer Topology

DayFlow utilizes **MongoDB 6.0+** with **Mongoose 8.x** as an Object Document Mapper. The persistence layer enforces strict multi-tenant isolation, compound indexed query paths, and efficient aggregation pipelines.

Connection pooling is optimized for serverless environments (Next.js Edge & Node.js runtimes) using a cached global singleton pattern (`global.mongoose`).

---

## 2. Document Models & Compound Indexes

### 2.1. Task Model (`Task`)
- **Collection**: `tasks`
- **Fields**: `userId`, `title`, `description`, `status`, `priority`, `category`, `dueDateKey`, `scheduledStartAt`, `scheduledEndAt`, `estimatedMinutes`, `actualMinutes`, `subtasks`, `tags`, `completedAt`, `createdAt`, `updatedAt`
- **Compound Indexes**:
  - `{ userId: 1, status: 1, dueDateKey: 1 }` (Primary view & filter index)
  - `{ userId: 1, category: 1, priority: 1 }` (Categorical filtering)
  - `{ userId: 1, completedAt: 1 }` (Analytics aggregation)

### 2.2. Event & Reminder Model (`Event`, `Reminder`)
- **Collections**: `events`, `reminders`
- **Fields (Event)**: `userId`, `title`, `description`, `startAt`, `endAt`, `startDateKey`, `endDateKey`, `isAllDay`, `category`, `reminders`, `color`
- **Compound Indexes**:
  - `{ userId: 1, startAt: 1, endAt: 1 }` (Range query optimization)
  - `{ userId: 1, startDateKey: 1 }` (Calendar day cell lookup)
- **Fields (Reminder)**: `userId`, `eventId`, `title`, `scheduledAt`, `status`, `offsetMinutes`
- **Compound Indexes**:
  - `{ userId: 1, status: 1, scheduledAt: 1 }` (Pending reminder queue polling)

### 2.3. Habit & HabitLog Model (`Habit`, `HabitLog`)
- **Collections**: `habits`, `habit_logs`
- **Fields (Habit)**: `userId`, `name`, `frequency`, `targetPerPeriod`, `category`, `scheduledDays`, `color`, `icon`, `currentStreak`, `longestStreak`, `isArchived`
- **Compound Indexes (Habit)**:
  - `{ userId: 1, isArchived: 1, sortOrder: 1 }`
- **Fields (HabitLog)**: `userId`, `habitId`, `dateKey`, `status`, `notes`, `completedAt`
- **Unique Compound Index (HabitLog)**:
  - `{ userId: 1, habitId: 1, dateKey: 1 }` (Enforces idempotency and eliminates race condition check-ins)

### 2.4. Focus Session Model (`FocusSession`)
- **Collections**: `focus_sessions`
- **Fields**: `userId`, `taskId`, `type`, `plannedDurationMinutes`, `actualDurationMinutes`, `startedAt`, `endsAt`, `completedAt`, `status`, `pausedAt`, `remainingSeconds`
- **Compound Indexes**:
  - `{ userId: 1, status: 1, startedAt: -1 }` (Active session lookup and background sync)
  - `{ userId: 1, completedAt: 1 }` (Focus duration rollups)

### 2.5. Notes & Interview Questions (`InterviewNote`, `InterviewQuestion`)
- **Collections**: `interview_notes`, `interview_questions`
- **Compound Indexes (Note)**:
  - `{ userId: 1, isPinned: -1, updatedAt: -1 }` (Dashboard pinned float sorting)
  - `{ userId: 1, category: 1, isArchived: 1 }`
- **Compound Indexes (Question)**:
  - `{ userId: 1, nextReviewDateKey: 1 }` (Spaced repetition queue)
  - `{ userId: 1, difficulty: 1, category: 1 }`

---

## 3. High-Performance Aggregation Pipelines

### Productivity Score Calculation Pipeline
The Analytics engine executes a single multi-facet aggregation pipeline across `tasks`, `habit_logs`, and `focus_sessions` bounded by `userId` and ISO dates:

```javascript
db.focus_sessions.aggregate([
  {
    $match: {
      userId: authenticatedUserId,
      status: "completed",
      completedAt: { $gte: startDate, $lte: endDate }
    }
  },
  {
    $group: {
      _id: { $dateToString: { format: "%Y-%m-%d", date: "$completedAt", timezone: userTimezone } },
      totalMinutes: { $sum: "$actualDurationMinutes" },
      sessionCount: { $sum: 1 }
    }
  },
  { $sort: { _id: 1 } }
]);
```
