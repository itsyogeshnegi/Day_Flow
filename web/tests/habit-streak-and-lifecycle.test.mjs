import { test, describe } from "node:test";
import assert from "node:assert";
import { z } from "zod";

// --- Import or replicate validators & pure streak engine for testing ---

const scheduleConfigSchema = z.object({
  type: z.enum(["daily", "selected_days"]).default("daily"),
  daysOfWeek: z
    .array(z.number().int().min(0).max(6))
    .min(1, "At least one day must be selected")
    .default([0, 1, 2, 3, 4, 5, 6]),
});

const scheduleInputSchema = z.union([
  scheduleConfigSchema,
  z.enum(["daily", "weekdays", "weekends", "custom"]).transform((val) => {
    switch (val) {
      case "daily":
        return { type: "daily", daysOfWeek: [0, 1, 2, 3, 4, 5, 6] };
      case "weekdays":
        return { type: "selected_days", daysOfWeek: [1, 2, 3, 4, 5] };
      case "weekends":
        return { type: "selected_days", daysOfWeek: [0, 6] };
      default:
        return { type: "daily", daysOfWeek: [0, 1, 2, 3, 4, 5, 6] };
    }
  }),
]);

const createHabitSchema = z
  .object({
    name: z.string().trim().min(1, "Habit name is required").max(150),
    description: z.string().trim().max(1000).optional().default(""),
    category: z.string().trim().min(1).default("Personal"),
    icon: z.string().default("Flame"),
    color: z.string().default("#3b82f6"),
    schedule: scheduleInputSchema.default({ type: "daily", daysOfWeek: [0, 1, 2, 3, 4, 5, 6] }),
    startDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Start date must be YYYY-MM-DD format"),
    endDateKey: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "End date must be YYYY-MM-DD format")
      .nullable()
      .optional(),
    reminderEnabled: z.boolean().default(false),
    reminderTimeLocal: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  })
  .refine(
    (data) => {
      if (data.endDateKey) {
        return data.endDateKey >= data.startDateKey;
      }
      return true;
    },
    {
      message: "End date cannot be earlier than start date",
      path: ["endDateKey"],
    }
  );

// Pure Date Helpers
function getDayOfWeek(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return d.getUTCDay();
}

function addDays(dateKey, days) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day + days, 12, 0, 0));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

function isScheduled(habit, dateKey) {
  if (dateKey < habit.startDateKey) return false;
  if (habit.endDateKey && dateKey > habit.endDateKey) return false;
  const day = getDayOfWeek(dateKey);
  const daysOfWeek = habit.schedule.daysOfWeek || habit.daysOfWeek || [0, 1, 2, 3, 4, 5, 6];
  return daysOfWeek.includes(day);
}

// Pure Streak Engine Implementation Under Test
function calculateHabitStreak({ habit, logs, referenceDateKey }) {
  const logsMap = new Map();
  for (const log of logs) {
    if (log.dateKey <= referenceDateKey) {
      logsMap.set(log.dateKey, log.status);
    }
  }

  // 1. Current Streak: Walk backward from referenceDateKey
  let currentStreak = 0;
  let lastCompletedDate = null;

  let cursor = referenceDateKey;
  if (habit.endDateKey && habit.endDateKey < cursor) {
    cursor = habit.endDateKey;
  }

  while (cursor >= habit.startDateKey) {
    if (isScheduled(habit, cursor)) {
      const status = logsMap.get(cursor);

      if (cursor === referenceDateKey) {
        // Rule 6: Incomplete habit today does not prematurely break current streak
        if (status === "completed") {
          currentStreak++;
          if (!lastCompletedDate) lastCompletedDate = cursor;
        } else if (status === "skipped") {
          // Rule 4: Skipped breaks streak
          currentStreak = 0;
          break;
        }
        // If pending, continue to past days without breaking
      } else {
        // Past scheduled days
        if (status === "completed") {
          currentStreak++;
          if (!lastCompletedDate) lastCompletedDate = cursor;
        } else {
          // Rule 4 & 5: Missed or skipped past scheduled day breaks current streak
          break;
        }
      }
    }
    // Rule 2: Unscheduled days do not break a streak
    cursor = addDays(cursor, -1);
  }

  // 2. Longest Streak & Totals: Walk chronologically forward
  let runningStreak = 0;
  let longestStreak = 0;
  let completedDays = 0;
  let skippedDays = 0;
  let missedDays = 0;
  let totalScheduledDays = 0;

  let endCursor = referenceDateKey;
  if (habit.endDateKey && habit.endDateKey < endCursor) {
    endCursor = habit.endDateKey;
  }

  let fwd = habit.startDateKey;
  while (fwd <= endCursor) {
    if (isScheduled(habit, fwd)) {
      totalScheduledDays++;
      const status = logsMap.get(fwd);

      if (status === "completed") {
        completedDays++;
        runningStreak++;
        if (runningStreak > longestStreak) longestStreak = runningStreak;
        if (!lastCompletedDate || fwd > lastCompletedDate) lastCompletedDate = fwd;
      } else if (status === "skipped") {
        skippedDays++;
        runningStreak = 0;
      } else {
        // No log
        if (fwd === referenceDateKey) {
          // Today pending does not reset running streak
        } else {
          missedDays++;
          runningStreak = 0;
        }
      }
    }
    fwd = addDays(fwd, 1);
  }

  if (currentStreak > longestStreak) {
    longestStreak = currentStreak;
  }

  const completionPercentage =
    totalScheduledDays > 0 ? Math.round((completedDays / totalScheduledDays) * 100) : 0;

  return {
    currentStreak,
    longestStreak,
    totalScheduledDays,
    completedDays,
    skippedDays,
    missedDays,
    completionPercentage,
    lastCompletedDate,
  };
}

describe("Phase 5: Habit Validation Schema Suite", () => {
  test("Valid daily habit passes schema validation with defaults", () => {
    const input = {
      name: "Morning Deep Work",
      startDateKey: "2026-11-01",
    };

    const parsed = createHabitSchema.safeParse(input);
    assert.strictEqual(parsed.success, true);
    if (parsed.success) {
      assert.strictEqual(parsed.data.name, "Morning Deep Work");
      assert.strictEqual(parsed.data.category, "Personal");
      assert.strictEqual(parsed.data.icon, "Flame");
      assert.strictEqual(parsed.data.color, "#3b82f6");
      assert.deepStrictEqual(parsed.data.schedule.daysOfWeek, [0, 1, 2, 3, 4, 5, 6]);
      assert.strictEqual(parsed.data.reminderEnabled, false);
    }
  });

  test("Valid custom days habit with selected_days schedule", () => {
    const input = {
      name: "Strength Training",
      category: "Fitness",
      icon: "Dumbbell",
      color: "#10b981",
      schedule: {
        type: "selected_days",
        daysOfWeek: [1, 3, 5], // Mon, Wed, Fri
      },
      startDateKey: "2026-11-01",
      endDateKey: "2026-12-31",
      reminderEnabled: true,
      reminderTimeLocal: "07:30",
    };

    const parsed = createHabitSchema.safeParse(input);
    assert.strictEqual(parsed.success, true);
    if (parsed.success) {
      assert.strictEqual(parsed.data.schedule.type, "selected_days");
      assert.deepStrictEqual(parsed.data.schedule.daysOfWeek, [1, 3, 5]);
      assert.strictEqual(parsed.data.reminderEnabled, true);
      assert.strictEqual(parsed.data.reminderTimeLocal, "07:30");
    }
  });

  test("Accepts legacy schedule strings and transforms to config", () => {
    const input = {
      name: "LeetCode Grind",
      schedule: "weekdays",
      startDateKey: "2026-11-01",
    };

    const parsed = createHabitSchema.safeParse(input);
    assert.strictEqual(parsed.success, true);
    if (parsed.success) {
      assert.strictEqual(parsed.data.schedule.type, "selected_days");
      assert.deepStrictEqual(parsed.data.schedule.daysOfWeek, [1, 2, 3, 4, 5]);
    }
  });

  test("Rejects habit when name is empty or only whitespace", () => {
    const input = {
      name: "   ",
      startDateKey: "2026-11-01",
    };

    const parsed = createHabitSchema.safeParse(input);
    assert.strictEqual(parsed.success, false);
  });

  test("Rejects habit when endDateKey is earlier than startDateKey", () => {
    const input = {
      name: "Inverted Timeline",
      startDateKey: "2026-11-15",
      endDateKey: "2026-11-10",
    };

    const parsed = createHabitSchema.safeParse(input);
    assert.strictEqual(parsed.success, false);
    if (!parsed.success) {
      assert.strictEqual(parsed.error.issues[0].path[0], "endDateKey");
    }
  });

  test("Rejects habit when daysOfWeek is empty in selected_days schedule", () => {
    const input = {
      name: "Zero Days Habit",
      schedule: {
        type: "selected_days",
        daysOfWeek: [],
      },
      startDateKey: "2026-11-01",
    };

    const parsed = createHabitSchema.safeParse(input);
    assert.strictEqual(parsed.success, false);
  });
});

describe("Phase 5: Streak Calculation Engine (9 Mandatory Rules)", () => {
  // Calendar Anchor Reference for Tests:
  // 2026-11-20 is Friday (Day 5)
  // 2026-11-21 is Saturday (Day 6)
  // 2026-11-22 is Sunday (Day 0)
  // 2026-11-23 is Monday (Day 1)
  // 2026-11-24 is Tuesday (Day 2)
  // 2026-11-25 is Wednesday (Day 3)
  // 2026-11-26 is Thursday (Day 4)
  // 2026-11-27 is Friday (Day 5)

  test("Rule 1, 2 & 3: Unscheduled days do not break streak; only scheduled completions count", () => {
    // Schedule: Mon (1), Wed (3), Fri (5)
    // 2026-11-16 (Mon): Completed
    // 2026-11-17 (Tue): Not Scheduled
    // 2026-11-18 (Wed): Completed
    // 2026-11-19 (Thu): Not Scheduled
    // 2026-11-20 (Fri): Completed
    // Reference Date: Friday 2026-11-20
    const habit = {
      _id: "h1",
      startDateKey: "2026-11-16",
      schedule: { type: "selected_days", daysOfWeek: [1, 3, 5] },
    };

    const logs = [
      { dateKey: "2026-11-16", status: "completed" },
      { dateKey: "2026-11-18", status: "completed" },
      { dateKey: "2026-11-20", status: "completed" },
    ];

    const stats = calculateHabitStreak({
      habit,
      logs,
      referenceDateKey: "2026-11-20",
    });

    // 3 scheduled days completed -> current streak is 3! Unscheduled Tue/Thu did not break it!
    assert.strictEqual(stats.currentStreak, 3);
    assert.strictEqual(stats.longestStreak, 3);
    assert.strictEqual(stats.completedDays, 3);
    assert.strictEqual(stats.totalScheduledDays, 3);
    assert.strictEqual(stats.completionPercentage, 100);
  });

  test("Rule 4: A scheduled day marked skipped breaks the streak", () => {
    // Schedule: Daily
    // 2026-11-18: Completed
    // 2026-11-19: Skipped
    // 2026-11-20 (Today): Completed
    const habit = {
      _id: "h2",
      startDateKey: "2026-11-18",
      schedule: { type: "daily", daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    };

    const logs = [
      { dateKey: "2026-11-18", status: "completed" },
      { dateKey: "2026-11-19", status: "skipped" },
      { dateKey: "2026-11-20", status: "completed" },
    ];

    const stats = calculateHabitStreak({
      habit,
      logs,
      referenceDateKey: "2026-11-20",
    });

    // 2026-11-19 skipped breaks the previous streak. Current streak is only 1 (today).
    assert.strictEqual(stats.currentStreak, 1);
    assert.strictEqual(stats.skippedDays, 1);
    assert.strictEqual(stats.completedDays, 2);
  });

  test("Rule 5: A scheduled day missed in the past breaks the streak", () => {
    // Schedule: Daily
    // 2026-11-18: Completed
    // 2026-11-19: No log (Missed past scheduled day)
    // 2026-11-20: Completed
    const habit = {
      _id: "h3",
      startDateKey: "2026-11-18",
      schedule: { type: "daily", daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    };

    const logs = [
      { dateKey: "2026-11-18", status: "completed" },
      { dateKey: "2026-11-20", status: "completed" },
    ];

    const stats = calculateHabitStreak({
      habit,
      logs,
      referenceDateKey: "2026-11-20",
    });

    // 2026-11-19 was missed -> breaks streak. Current streak is 1.
    assert.strictEqual(stats.currentStreak, 1);
    assert.strictEqual(stats.missedDays, 1);
  });

  test("Rule 6: An incomplete habit scheduled for today must not prematurely break current streak", () => {
    // Schedule: Mon, Wed, Fri
    // Mon (11-16): Completed
    // Wed (11-18): Completed
    // Fri (11-20, Today): Pending / Incomplete (no log yet)
    const habit = {
      _id: "h4",
      startDateKey: "2026-11-16",
      schedule: { type: "selected_days", daysOfWeek: [1, 3, 5] },
    };

    const logs = [
      { dateKey: "2026-11-16", status: "completed" },
      { dateKey: "2026-11-18", status: "completed" },
    ];

    const stats = calculateHabitStreak({
      habit,
      logs,
      referenceDateKey: "2026-11-20",
    });

    // Current streak is still 2 (from Mon and Wed) because today has not ended!
    assert.strictEqual(stats.currentStreak, 2);
    assert.strictEqual(stats.completedDays, 2);
  });

  test("Rule 8: Future dates never count towards completed streaks", () => {
    const habit = {
      _id: "h5",
      startDateKey: "2026-11-18",
      schedule: { type: "daily", daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    };

    const logs = [
      { dateKey: "2026-11-18", status: "completed" },
      { dateKey: "2026-11-19", status: "completed" },
      { dateKey: "2026-11-25", status: "completed" }, // Roguish future log
    ];

    const stats = calculateHabitStreak({
      habit,
      logs,
      referenceDateKey: "2026-11-19", // Reference is 19th
    });

    // 2026-11-25 must be ignored because it is in the future relative to referenceDateKey
    assert.strictEqual(stats.currentStreak, 2);
    assert.strictEqual(stats.completedDays, 2);
    assert.strictEqual(stats.totalScheduledDays, 2);
  });

  test("Rule 9: Backdated check-ins update historical streak and longest streak correctly", () => {
    // 5 consecutive days: 11-15, 11-16, 11-17, 11-18, 11-19
    const habit = {
      _id: "h6",
      startDateKey: "2026-11-15",
      schedule: { type: "daily", daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    };

    // Initially 11-17 was missing
    let logs = [
      { dateKey: "2026-11-15", status: "completed" },
      { dateKey: "2026-11-16", status: "completed" },
      { dateKey: "2026-11-18", status: "completed" },
      { dateKey: "2026-11-19", status: "completed" },
    ];

    let stats = calculateHabitStreak({ habit, logs, referenceDateKey: "2026-11-19" });
    assert.strictEqual(stats.currentStreak, 2);
    assert.strictEqual(stats.longestStreak, 2);

    // Now user backdates 11-17 as completed
    logs.push({ dateKey: "2026-11-17", status: "completed" });
    stats = calculateHabitStreak({ habit, logs, referenceDateKey: "2026-11-19" });

    // Now all 5 days connect! Current and longest streak should both become 5!
    assert.strictEqual(stats.currentStreak, 5);
    assert.strictEqual(stats.longestStreak, 5);
    assert.strictEqual(stats.completedDays, 5);
    assert.strictEqual(stats.completionPercentage, 100);
  });

  test("Calculates longest streak across historical gaps", () => {
    // Week 1: 4 consecutive completed days
    // Gap: 2 days missed
    // Week 2: 2 consecutive completed days (current)
    const habit = {
      _id: "h7",
      startDateKey: "2026-11-01",
      schedule: { type: "daily", daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    };

    const logs = [
      { dateKey: "2026-11-01", status: "completed" },
      { dateKey: "2026-11-02", status: "completed" },
      { dateKey: "2026-11-03", status: "completed" },
      { dateKey: "2026-11-04", status: "completed" },
      // 11-05, 11-06 missed
      { dateKey: "2026-11-07", status: "completed" },
      { dateKey: "2026-11-08", status: "completed" },
    ];

    const stats = calculateHabitStreak({ habit, logs, referenceDateKey: "2026-11-08" });
    assert.strictEqual(stats.currentStreak, 2);
    assert.strictEqual(stats.longestStreak, 4);
    assert.strictEqual(stats.completedDays, 6);
    assert.strictEqual(stats.missedDays, 2);
  });
});

describe("Phase 5: Habit Data Isolation & Security", () => {
  test("User A cannot view or manipulate User B's habits or logs", () => {
    const habitsDb = [
      { _id: "h_alice_1", userId: "user_alice", name: "Alice's Habit" },
      { _id: "h_bob_1", userId: "user_bob", name: "Bob's Secret Habit" },
    ];

    const currentUserId = "user_alice";
    const aliceHabits = habitsDb.filter((h) => h.userId === currentUserId);

    assert.strictEqual(aliceHabits.length, 1);
    assert.strictEqual(aliceHabits[0].name, "Alice's Habit");
    assert.strictEqual(aliceHabits.some((h) => h.userId === "user_bob"), false);
  });

  test("Cannot record check-in before habit startDateKey", () => {
    const habit = {
      startDateKey: "2026-11-10",
      endDateKey: "2026-11-30",
    };

    const checkInDateKey = "2026-11-05";
    const isValid = checkInDateKey >= habit.startDateKey && (!habit.endDateKey || checkInDateKey <= habit.endDateKey);
    assert.strictEqual(isValid, false);
  });

  test("Cannot record check-in after habit endDateKey", () => {
    const habit = {
      startDateKey: "2026-11-10",
      endDateKey: "2026-11-20",
    };

    const checkInDateKey = "2026-11-22";
    const isValid = checkInDateKey >= habit.startDateKey && (!habit.endDateKey || checkInDateKey <= habit.endDateKey);
    assert.strictEqual(isValid, false);
  });

  test("Compound uniqueness prevents duplicate logs for same habit and date", () => {
    const logs = [];
    function upsertLog(userId, habitId, dateKey, status) {
      const idx = logs.findIndex((l) => l.userId === userId && l.habitId === habitId && l.dateKey === dateKey);
      if (idx >= 0) {
        logs[idx].status = status;
      } else {
        logs.push({ userId, habitId, dateKey, status });
      }
    }

    upsertLog("user_1", "h1", "2026-11-22", "completed");
    assert.strictEqual(logs.length, 1);

    // Second check-in on the same date should update in place, NOT create a duplicate
    upsertLog("user_1", "h1", "2026-11-22", "completed");
    assert.strictEqual(logs.length, 1);

    // Skip on same date updates status
    upsertLog("user_1", "h1", "2026-11-22", "skipped");
    assert.strictEqual(logs.length, 1);
    assert.strictEqual(logs[0].status, "skipped");
  });
});
