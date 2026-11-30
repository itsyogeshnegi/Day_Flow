# DayFlow REST API Reference (v1)

All endpoints require authentication via Bearer token in the `Authorization` header (`Authorization: Bearer <clerk_jwt>`) or valid Clerk session cookie, with the exception of `/api/health`.

---

## 1. System Health

### `GET /api/health`
Zero-credential health check for load balancers and container monitors.
- **Auth**: None
- **Response**:
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "environment": "production",
  "timestamp": "2026-11-24T12:00:00.000Z",
  "uptimeSeconds": 14205,
  "latencyMs": 14,
  "services": {
    "api": "operational",
    "database": "connected"
  }
}
```

---

## 2. User & Preferences

### `GET /api/v1/me`
Retrieve currently authenticated user profile and synchronization status.
- **Auth**: Required
- **Response**:
```json
{
  "user": {
    "id": "user_2a...",
    "email": "developer@dayflow.dev",
    "fullName": "Jane Architect",
    "theme": "dark",
    "timezone": "Asia/Kolkata",
    "dailyFocusTargetMinutes": 120
  }
}
```

### `PATCH /api/v1/me`
Update user profile and workspace preferences.
- **Request Body**:
```json
{
  "theme": "dark",
  "timezone": "America/New_York",
  "dailyFocusTargetMinutes": 150
}
```

---

## 3. Tasks Management

### `GET /api/v1/tasks`
List user tasks with filtering, sorting, and pagination.
- **Query Params**: `status`, `priority`, `category`, `dueDateKey`, `search`, `page`, `limit`
- **Response**:
```json
{
  "tasks": [
    {
      "_id": "674...",
      "title": "Deploy Phase 10 to production",
      "status": "todo",
      "priority": "urgent",
      "category": "work",
      "dueDateKey": "2026-11-25",
      "estimatedMinutes": 45,
      "subtasks": [{ "id": "sub_1", "title": "Run CI", "completed": true }]
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

### `POST /api/v1/tasks`
Create a new task.
- **Request Body**:
```json
{
  "title": "Audit database indexes",
  "status": "todo",
  "priority": "high",
  "category": "engineering",
  "dueDateKey": "2026-11-26",
  "estimatedMinutes": 60,
  "tags": ["database", "audit"]
}
```

### `PATCH /api/v1/tasks/:id`
Update an existing task or toggle completion.

### `DELETE /api/v1/tasks/:id`
Delete a task and cascade its subtasks.

### `GET /api/v1/tasks/summary`
Get aggregate task completion metrics.

---

## 4. Calendar & Reminders

### `GET /api/v1/events`
Fetch calendar events and scheduled tasks within a date boundary.
- **Query Params**: `from` (YYYY-MM-DD), `to` (YYYY-MM-DD), `includeTasks` (boolean)

### `POST /api/v1/events`
Create a scheduled calendar event with automated reminders.
- **Request Body**:
```json
{
  "title": "System Architecture Review",
  "startAt": "2026-11-25T14:00:00.000Z",
  "endAt": "2026-11-25T15:00:00.000Z",
  "isAllDay": false,
  "category": "work",
  "reminders": [{ "type": "notification", "offsetMinutes": 15 }]
}
```

### `GET /api/v1/reminders`
Retrieve pending user reminders.

### `PATCH /api/v1/reminders/:id`
Acknowledge or dismiss a reminder (`{ "status": "acknowledged" | "dismissed" }`).

---

## 5. Habits & Streak Tracking

### `GET /api/v1/habits`
List user habits with calculated current streaks and historical bests.

### `POST /api/v1/habits`
Create a habit.
- **Request Body**:
```json
{
  "name": "Solve 2 LeetCode Problems",
  "frequency": "daily",
  "targetPerPeriod": 1,
  "category": "growth",
  "scheduledDays": [1, 2, 3, 4, 5]
}
```

### `POST /api/v1/habits/logs`
Record a habit completion check-in.
- **Request Body**:
```json
{
  "habitId": "674...",
  "dateKey": "2026-11-24",
  "status": "completed"
}
```

---

## 6. Pomodoro Focus Sessions

### `GET /api/v1/focus/sessions`
Fetch focus session history.

### `POST /api/v1/focus/sessions`
Start a new focus session (server-authoritative timestamps).
- **Request Body**:
```json
{
  "type": "pomodoro",
  "plannedDurationMinutes": 25,
  "taskId": "674..."
}
```

### `PATCH /api/v1/focus/sessions/:id`
Pause, resume, complete, or interrupt a focus session.
- **Request Body**: `{ "action": "pause" | "resume" | "complete" | "interrupt" }`

### `GET /api/v1/focus/summary`
Get daily/weekly focus session stats, completed intervals, and total focus minutes.

---

## 7. Notes & Knowledge Management

### `GET /api/v1/notes`
Query technical notes with tag and category filtering.

### `POST /api/v1/notes`
Create a Markdown technical note.
- **Request Body**:
```json
{
  "title": "System Design: Distributed Cache Invalidation",
  "category": "system_design",
  "contentMarkdown": "# Cache Patterns\n\n- Write-through\n- Write-back",
  "tags": ["distributed-systems", "cache"],
  "isPinned": true
}
```

### `GET /api/v1/notes/export`
Export all user notes as a single structured Markdown file or JSON package.

---

## 8. Technical Interview Question Bank

### `GET /api/v1/questions`
Query interview question bank.

### `POST /api/v1/questions`
Create a technical question.
- **Request Body**:
```json
{
  "title": "Design a Distributed Rate Limiter",
  "category": "system_design",
  "difficulty": "hard",
  "questionMarkdown": "How would you design a rate limiter handling 100k RPS?",
  "answerMarkdown": "Use Redis sliding window logs or token buckets with Lua scripts.",
  "tags": ["redis", "rate-limiting"]
}
```

### `POST /api/v1/questions/:id/review`
Submit spaced repetition review score (1–5) to calculate next review date.

### `GET /api/v1/questions/revision-summary`
Get counts of questions due for revision today and review readiness metrics.

---

## 9. Productivity Analytics

### `GET /api/v1/analytics`
Compute comprehensive productivity metrics, daily focus distributions, and task completion trends.
- **Query Params**: `period` (`last_7_days`, `last_30_days`, `this_month`, `custom`), `startDate`, `endDate`, `timezone`

### `GET /api/v1/analytics/export`
Download sanitized RFC 4180 CSV export of tasks, habits, focus, or combined summary.
- **Rate Limit**: 5 requests per minute.
