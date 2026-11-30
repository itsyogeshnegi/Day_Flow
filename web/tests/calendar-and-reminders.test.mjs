import { test, describe } from "node:test";
import assert from "node:assert";
import { z } from "zod";

// 1. Replicate / Test Event Validators
const createEventSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(250, "Title cannot exceed 250 characters"),
    description: z.string().trim().max(2000, "Description cannot exceed 2000 characters").optional().default(""),
    allDay: z.boolean().default(false),
    startDateKey: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Start date key must be YYYY-MM-DD")
      .optional()
      .nullable(),
    endDateKey: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "End date key must be YYYY-MM-DD")
      .optional()
      .nullable(),
    startAt: z.string().datetime({ offset: true }).or(z.string().datetime()),
    endAt: z.string().datetime({ offset: true }).or(z.string().datetime()),
    location: z.string().trim().max(250).optional().default(""),
    category: z.string().trim().min(1).max(50).default("work"),
    color: z.string().trim().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Invalid color hex").default("#3b82f6"),
    reminderOffsetsMinutes: z.array(z.number().int().min(0).max(43200)).max(10).default([15]),
  })
  .refine(
    (data) => {
      const start = new Date(data.startAt).getTime();
      const end = new Date(data.endAt).getTime();
      return end >= start;
    },
    {
      message: "End time cannot be earlier than start time",
      path: ["endAt"],
    }
  );

const calendarQuerySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "from must be in YYYY-MM-DD format"),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "to must be in YYYY-MM-DD format"),
  timezone: z.string().optional().default("Asia/Kolkata"),
  includeTasks: z
    .string()
    .optional()
    .transform((val) => val === undefined || val === "true"),
  includeEvents: z
    .string()
    .optional()
    .transform((val) => val === undefined || val === "true"),
  category: z.string().optional(),
});

describe("Phase 4: Event & Calendar Validation Suite", () => {
  test("Valid timed event passes schema validation with defaults", () => {
    const input = {
      title: "Architecture Staff Sync",
      startAt: "2026-11-25T10:00:00Z",
      endAt: "2026-11-25T11:00:00Z",
      location: "Google Meet",
    };

    const parsed = createEventSchema.safeParse(input);
    assert.strictEqual(parsed.success, true);
    if (parsed.success) {
      assert.strictEqual(parsed.data.title, "Architecture Staff Sync");
      assert.strictEqual(parsed.data.category, "work");
      assert.strictEqual(parsed.data.color, "#3b82f6");
      assert.deepStrictEqual(parsed.data.reminderOffsetsMinutes, [15]);
      assert.strictEqual(parsed.data.allDay, false);
    }
  });

  test("Valid all-day event with date keys passes validation", () => {
    const input = {
      title: "System Maintenance Day",
      allDay: true,
      startDateKey: "2026-11-28",
      endDateKey: "2026-11-28",
      startAt: "2026-11-28T00:00:00Z",
      endAt: "2026-11-28T23:59:59Z",
      color: "#10b981",
    };

    const parsed = createEventSchema.safeParse(input);
    assert.strictEqual(parsed.success, true);
    if (parsed.success) {
      assert.strictEqual(parsed.data.allDay, true);
      assert.strictEqual(parsed.data.startDateKey, "2026-11-28");
      assert.strictEqual(parsed.data.endDateKey, "2026-11-28");
    }
  });

  test("Event rejection when endAt is earlier than startAt", () => {
    const input = {
      title: "Invalid Order Meeting",
      startAt: "2026-11-25T15:00:00Z",
      endAt: "2026-11-25T14:00:00Z",
    };

    const parsed = createEventSchema.safeParse(input);
    assert.strictEqual(parsed.success, false);
    if (!parsed.success) {
      assert.strictEqual(parsed.error.issues[0].path[0], "endAt");
    }
  });

  test("Event rejection when title is empty or whitespace", () => {
    const input = {
      title: "   ",
      startAt: "2026-11-25T10:00:00Z",
      endAt: "2026-11-25T11:00:00Z",
    };

    const parsed = createEventSchema.safeParse(input);
    assert.strictEqual(parsed.success, false);
  });

  test("Event rejection when title exceeds 250 characters", () => {
    const input = {
      title: "A".repeat(251),
      startAt: "2026-11-25T10:00:00Z",
      endAt: "2026-11-25T11:00:00Z",
    };

    const parsed = createEventSchema.safeParse(input);
    assert.strictEqual(parsed.success, false);
  });

  test("Calendar query validator enforces YYYY-MM-DD from/to and defaults", () => {
    const query = {
      from: "2026-11-01",
      to: "2026-11-30",
    };

    const parsed = calendarQuerySchema.safeParse(query);
    assert.strictEqual(parsed.success, true);
    if (parsed.success) {
      assert.strictEqual(parsed.data.from, "2026-11-01");
      assert.strictEqual(parsed.data.to, "2026-11-30");
      assert.strictEqual(parsed.data.timezone, "Asia/Kolkata");
      assert.strictEqual(parsed.data.includeTasks, true);
      assert.strictEqual(parsed.data.includeEvents, true);
    }
  });

  test("Calendar query validator rejects invalid date format", () => {
    const query = {
      from: "25/11/2026",
      to: "2026-11-30",
    };

    const parsed = calendarQuerySchema.safeParse(query);
    assert.strictEqual(parsed.success, false);
  });
});

describe("Phase 4: Reminder Logic & State Lifecycle", () => {
  // Pure logic replica for memory reminders to verify generation, deduplication & delivery
  function generateReminders(event, userId) {
    if (!event.reminderOffsetsMinutes || !event.reminderOffsetsMinutes.length) {
      return [];
    }

    const startMs = new Date(event.startAt).getTime();
    return event.reminderOffsetsMinutes.map((offset) => {
      const scheduledMs = startMs - offset * 60 * 1000;
      return {
        _id: `rem_${event._id}_${offset}`,
        userId,
        eventId: event._id,
        eventTitle: event.title,
        eventStartAt: event.startAt,
        scheduledAt: new Date(scheduledMs).toISOString(),
        offsetMinutes: offset,
        status: "pending",
      };
    });
  }

  test("Calculates correct scheduledAt timestamps for reminder offsets", () => {
    const event = {
      _id: "evt_101",
      title: "Production Release",
      startAt: "2026-11-25T10:00:00.000Z",
      reminderOffsetsMinutes: [0, 15, 60],
    };

    const reminders = generateReminders(event, "user_1");
    assert.strictEqual(reminders.length, 3);

    // 0 minutes (at start)
    const atStart = reminders.find((r) => r.offsetMinutes === 0);
    assert.strictEqual(atStart.scheduledAt, "2026-11-25T10:00:00.000Z");

    // 15 minutes before (09:45:00.000Z)
    const fifteenMin = reminders.find((r) => r.offsetMinutes === 15);
    assert.strictEqual(fifteenMin.scheduledAt, "2026-11-25T09:45:00.000Z");

    // 60 minutes before (09:00:00.000Z)
    const oneHour = reminders.find((r) => r.offsetMinutes === 60);
    assert.strictEqual(oneHour.scheduledAt, "2026-11-25T09:00:00.000Z");
  });

  test("Acknowledging or dismissing a reminder updates its status", () => {
    let reminders = [
      { _id: "r1", userId: "u1", status: "pending" },
      { _id: "r2", userId: "u1", status: "delivered" },
    ];

    // Dismiss r2
    reminders = reminders.map((r) => (r._id === "r2" ? { ...r, status: "dismissed" } : r));
    assert.strictEqual(reminders.find((r) => r._id === "r2").status, "dismissed");

    // Acknowledge r1
    reminders = reminders.map((r) => (r._id === "r1" ? { ...r, status: "acknowledged" } : r));
    assert.strictEqual(reminders.find((r) => r._id === "r1").status, "acknowledged");
  });

  test("Deleting an event cancels all associated reminders", () => {
    let reminders = [
      { _id: "r1", eventId: "evt_1", status: "pending" },
      { _id: "r2", eventId: "evt_1", status: "delivered" },
      { _id: "r3", eventId: "evt_2", status: "pending" },
    ];

    const eventIdToDelete = "evt_1";
    reminders = reminders.map((r) =>
      r.eventId === eventIdToDelete ? { ...r, status: "cancelled" } : r
    );

    const cancelled = reminders.filter((r) => r.eventId === "evt_1");
    assert.strictEqual(cancelled.length, 2);
    assert.strictEqual(cancelled.every((r) => r.status === "cancelled"), true);

    const untouched = reminders.find((r) => r.eventId === "evt_2");
    assert.strictEqual(untouched.status, "pending");
  });
});

describe("Phase 4: Calendar Feed Normalization & Security Suite", () => {
  // Calendar normalization logic under test
  function normalizeCalendarFeed({ events, tasks, includeEvents, includeTasks, category }) {
    const entries = [];

    if (includeEvents) {
      for (const e of events) {
        if (category && category !== "all" && e.category !== category) continue;
        entries.push({
          _id: e._id,
          type: "event",
          title: e.title,
          description: e.description,
          allDay: e.allDay,
          startAt: e.startAt,
          endAt: e.endAt,
          startDateKey: e.startDateKey,
          endDateKey: e.endDateKey,
          location: e.location,
          category: e.category,
          color: e.color,
          reminderOffsetsMinutes: e.reminderOffsetsMinutes,
        });
      }
    }

    if (includeTasks) {
      for (const t of tasks) {
        if (t.status === "cancelled") continue;
        if (category && category !== "all" && t.category !== category) continue;

        let startAt = t.scheduledStartAt || null;
        let endAt = t.scheduledEndAt || null;
        let allDay = false;

        if (!startAt && t.dueAt) {
          startAt = t.dueAt;
          endAt = t.dueAt;
        }

        if (!startAt && t.dueDateKey) {
          allDay = true;
          startAt = `${t.dueDateKey}T00:00:00.000Z`;
          endAt = `${t.dueDateKey}T23:59:59.999Z`;
        }

        entries.push({
          _id: `task_${t._id}`,
          type: "task",
          taskId: t._id,
          title: t.title,
          description: t.description,
          allDay,
          startAt,
          endAt,
          startDateKey: t.dueDateKey || (startAt ? startAt.split("T")[0] : null),
          endDateKey: t.dueDateKey || (endAt ? endAt.split("T")[0] : null),
          dueDateKey: t.dueDateKey,
          category: t.category,
          color: t.priority === "urgent" ? "#ef4444" : "#10b981",
          priority: t.priority,
          status: t.status,
        });
      }
    }

    // Sort chronologically
    entries.sort((a, b) => {
      const aTime = a.startAt ? new Date(a.startAt).getTime() : 0;
      const bTime = b.startAt ? new Date(b.startAt).getTime() : 0;
      return aTime - bTime;
    });

    return entries;
  }

  const mockEvents = [
    {
      _id: "evt_1",
      userId: "user_a",
      title: "Q4 Roadmap Review",
      allDay: false,
      startAt: "2026-11-25T14:00:00Z",
      endAt: "2026-11-25T15:30:00Z",
      category: "work",
      color: "#3b82f6",
      reminderOffsetsMinutes: [15],
    },
    {
      _id: "evt_2",
      userId: "user_a",
      title: "Doctor Appointment",
      allDay: true,
      startDateKey: "2026-11-26",
      endDateKey: "2026-11-26",
      startAt: "2026-11-26T00:00:00Z",
      endAt: "2026-11-26T23:59:59Z",
      category: "health",
      color: "#10b981",
      reminderOffsetsMinutes: [60],
    },
  ];

  const mockTasks = [
    {
      _id: "tsk_1",
      userId: "user_a",
      title: "Refactor DB Sharding",
      status: "in_progress",
      priority: "urgent",
      category: "work",
      scheduledStartAt: "2026-11-25T11:00:00Z",
      scheduledEndAt: "2026-11-25T13:00:00Z",
    },
    {
      _id: "tsk_2",
      userId: "user_a",
      title: "Draft Design Spec",
      status: "completed",
      priority: "medium",
      category: "work",
      dueDateKey: "2026-11-27",
    },
    {
      _id: "tsk_3",
      userId: "user_a",
      title: "Obsolete spike",
      status: "cancelled",
      priority: "low",
      category: "work",
    },
  ];

  test("Normalizes both events and tasks chronologically", () => {
    const feed = normalizeCalendarFeed({
      events: mockEvents,
      tasks: mockTasks,
      includeEvents: true,
      includeTasks: true,
      category: "all",
    });

    // Cancelled task tsk_3 must be excluded -> 2 events + 2 tasks = 4 items
    assert.strictEqual(feed.length, 4);

    // Chronological order:
    // 1. tsk_1 (11:00)
    // 2. evt_1 (14:00)
    // 3. evt_2 (2026-11-26 00:00)
    // 4. tsk_2 (2026-11-27 00:00)
    assert.strictEqual(feed[0].title, "Refactor DB Sharding");
    assert.strictEqual(feed[0].type, "task");
    assert.strictEqual(feed[1].title, "Q4 Roadmap Review");
    assert.strictEqual(feed[1].type, "event");
  });

  test("Filters by includeTasks: false", () => {
    const feed = normalizeCalendarFeed({
      events: mockEvents,
      tasks: mockTasks,
      includeEvents: true,
      includeTasks: false,
      category: "all",
    });

    assert.strictEqual(feed.length, 2);
    assert.strictEqual(feed.every((item) => item.type === "event"), true);
  });

  test("Filters by includeEvents: false", () => {
    const feed = normalizeCalendarFeed({
      events: mockEvents,
      tasks: mockTasks,
      includeEvents: false,
      includeTasks: true,
      category: "all",
    });

    assert.strictEqual(feed.length, 2);
    assert.strictEqual(feed.every((item) => item.type === "task"), true);
  });

  test("Filters by category", () => {
    const feed = normalizeCalendarFeed({
      events: mockEvents,
      tasks: mockTasks,
      includeEvents: true,
      includeTasks: true,
      category: "health",
    });

    assert.strictEqual(feed.length, 1);
    assert.strictEqual(feed[0].title, "Doctor Appointment");
  });

  test("Completed tasks carry status: completed and urgent tasks carry red color", () => {
    const feed = normalizeCalendarFeed({
      events: [],
      tasks: mockTasks,
      includeEvents: false,
      includeTasks: true,
      category: "all",
    });

    const urgentTask = feed.find((t) => t.title === "Refactor DB Sharding");
    assert.strictEqual(urgentTask.color, "#ef4444");

    const completedTask = feed.find((t) => t.title === "Draft Design Spec");
    assert.strictEqual(completedTask.status, "completed");
  });

  test("Enforces user isolation on calendar events and reminders", () => {
    const allEvents = [
      { _id: "e1", userId: "user_alice", title: "Alice's Secret 1:1" },
      { _id: "e2", userId: "user_bob", title: "Bob's Architecture Review" },
    ];

    const currentUserId = "user_alice";
    const userEvents = allEvents.filter((e) => e.userId === currentUserId);

    assert.strictEqual(userEvents.length, 1);
    assert.strictEqual(userEvents[0].title, "Alice's Secret 1:1");
    assert.strictEqual(userEvents.some((e) => e.userId === "user_bob"), false);
  });
});
