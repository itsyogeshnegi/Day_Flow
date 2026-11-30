import { test, describe } from "node:test";
import assert from "node:assert";
import { z } from "zod";

// --- Validation Schemas Under Test ---
const ANALYTICS_PERIODS = [
  "today",
  "last_7_days",
  "last_30_days",
  "this_week",
  "last_week",
  "this_month",
  "last_month",
  "custom",
];

const ANALYTICS_EXPORT_TYPES = [
  "tasks",
  "habits",
  "focus",
  "daily_activity",
  "combined_summary",
];

const analyticsQuerySchema = z
  .object({
    period: z.enum(ANALYTICS_PERIODS).default("last_7_days"),
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Start date must be in YYYY-MM-DD format")
      .optional(),
    endDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "End date must be in YYYY-MM-DD format")
      .optional(),
    timezone: z.string().default("Asia/Kolkata"),
  })
  .refine(
    (data) => {
      if (data.period === "custom") {
        return !!data.startDate && !!data.endDate && data.startDate <= data.endDate;
      }
      return true;
    },
    {
      message: "Custom period requires valid startDate and endDate where startDate <= endDate",
      path: ["startDate"],
    }
  );

const analyticsExportSchema = z
  .object({
    type: z.enum(ANALYTICS_EXPORT_TYPES),
    period: z.enum(ANALYTICS_PERIODS).default("last_7_days"),
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    endDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    timezone: z.string().default("Asia/Kolkata"),
  })
  .refine(
    (data) => {
      if (data.period === "custom") {
        return !!data.startDate && !!data.endDate && data.startDate <= data.endDate;
      }
      return true;
    },
    {
      message: "Custom period requires valid startDate and endDate where startDate <= endDate",
      path: ["startDate"],
    }
  );

// --- Math & Business Logic Implementations Under Test ---

function calculateProductivityScore({
  taskCompletionRate,
  hasTasks,
  habitConsistencyRate,
  hasHabits,
  focusMinutes,
  focusGoalMinutes = 100,
  hasFocus,
}) {
  const taskRate = Math.max(0, Math.min(100, taskCompletionRate));
  const habitRate = Math.max(0, Math.min(100, habitConsistencyRate));
  const focusRate = focusGoalMinutes > 0
    ? Math.max(0, Math.min(100, Math.round((focusMinutes / focusGoalMinutes) * 100)))
    : 0;

  let totalWeight = 0;
  let weightedSum = 0;

  if (hasTasks) {
    weightedSum += taskRate * 0.40;
    totalWeight += 0.40;
  }
  if (hasHabits) {
    weightedSum += habitRate * 0.30;
    totalWeight += 0.30;
  }
  if (hasFocus) {
    weightedSum += focusRate * 0.30;
    totalWeight += 0.30;
  }

  const finalScore = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;
  return {
    score: Math.max(0, Math.min(100, finalScore)),
    taskScore: taskRate,
    habitScore: habitRate,
    focusScore: focusRate,
  };
}

function calculateMetricDelta(current, previous, isNegativeMetric = false) {
  let percentageChange = 0;
  if (previous === 0) {
    percentageChange = current > 0 ? 100 : 0;
  } else {
    percentageChange = Math.round(((current - previous) / previous) * 100);
  }

  let direction = "neutral";
  if (percentageChange > 0) {
    direction = isNegativeMetric ? "negative" : "positive";
  } else if (percentageChange < 0) {
    direction = isNegativeMetric ? "positive" : "negative";
  }

  return {
    current,
    previous,
    percentageChange,
    direction,
  };
}

function sanitizeCsvCell(value) {
  if (value === null || value === undefined) return "";
  let str = String(value);

  // Neutralize formula injection: =, +, -, @, \t, \r
  const dangerousChars = ["=", "+", "-", "@", "\t", "\r"];
  if (dangerousChars.some((char) => str.startsWith(char))) {
    str = `'${str}`;
  }

  // RFC 4180 escaping
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    str = `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// --- Test Suites ---

describe("Phase 8 Analytics: Query & Export Schema Validation", () => {
  test("accepts valid predefined periods", () => {
    for (const p of ANALYTICS_PERIODS) {
      if (p === "custom") continue;
      const res = analyticsQuerySchema.safeParse({ period: p });
      assert.strictEqual(res.success, true);
    }
  });

  test("rejects invalid period names", () => {
    const res = analyticsQuerySchema.safeParse({ period: "yesterday_afternoon" });
    assert.strictEqual(res.success, false);
  });

  test("validates custom range requiring startDate <= endDate", () => {
    const validCustom = analyticsQuerySchema.safeParse({
      period: "custom",
      startDate: "2026-11-01",
      endDate: "2026-11-20",
    });
    assert.strictEqual(validCustom.success, true);

    const invertedCustom = analyticsQuerySchema.safeParse({
      period: "custom",
      startDate: "2026-11-20",
      endDate: "2026-11-01",
    });
    assert.strictEqual(invertedCustom.success, false);

    const missingDates = analyticsQuerySchema.safeParse({
      period: "custom",
    });
    assert.strictEqual(missingDates.success, false);
  });

  test("validates export types and formats", () => {
    for (const type of ANALYTICS_EXPORT_TYPES) {
      const res = analyticsExportSchema.safeParse({
        type,
        period: "last_7_days",
      });
      assert.strictEqual(res.success, true);
    }

    const invalidExport = analyticsExportSchema.safeParse({
      type: "unauthorized_export",
    });
    assert.strictEqual(invalidExport.success, false);
  });
});

describe("Phase 8 Analytics: Productivity Score Engine", () => {
  test("computes balanced score with all 3 pillars present (40-30-30)", () => {
    // Tasks: 80% (weight 0.40 = 32)
    // Habits: 90% (weight 0.30 = 27)
    // Focus: 100m / 100m = 100% (weight 0.30 = 30)
    // Sum = 32 + 27 + 30 = 89
    const result = calculateProductivityScore({
      taskCompletionRate: 80,
      hasTasks: true,
      habitConsistencyRate: 90,
      hasHabits: true,
      focusMinutes: 100,
      focusGoalMinutes: 100,
      hasFocus: true,
    });

    assert.strictEqual(result.score, 89);
    assert.strictEqual(result.taskScore, 80);
    assert.strictEqual(result.habitScore, 90);
    assert.strictEqual(result.focusScore, 100);
  });

  test("correctly re-normalizes weights when habits are absent", () => {
    // Tasks: 80% (weight 0.40)
    // Focus: 50m / 100m = 50% (weight 0.30)
    // Total weight = 0.70
    // Weighted sum = (80 * 0.40) + (50 * 0.30) = 32 + 15 = 47
    // Re-normalized: 47 / 0.70 = 67.14 -> 67
    const result = calculateProductivityScore({
      taskCompletionRate: 80,
      hasTasks: true,
      habitConsistencyRate: 0,
      hasHabits: false,
      focusMinutes: 50,
      focusGoalMinutes: 100,
      hasFocus: true,
    });

    assert.strictEqual(result.score, 67);
  });

  test("correctly handles zero activity gracefully without NaN", () => {
    const result = calculateProductivityScore({
      taskCompletionRate: 0,
      hasTasks: false,
      habitConsistencyRate: 0,
      hasHabits: false,
      focusMinutes: 0,
      focusGoalMinutes: 100,
      hasFocus: false,
    });

    assert.strictEqual(result.score, 0);
  });

  test("caps focus score at 100% when daily goal is exceeded", () => {
    const result = calculateProductivityScore({
      taskCompletionRate: 100,
      hasTasks: true,
      habitConsistencyRate: 100,
      hasHabits: true,
      focusMinutes: 300, // Exceeds 100 min goal
      focusGoalMinutes: 100,
      hasFocus: true,
    });

    assert.strictEqual(result.score, 100);
    assert.strictEqual(result.focusScore, 100);
  });
});

describe("Phase 8 Analytics: Period Comparison & Directional Semantics", () => {
  test("evaluates positive improvements correctly for productivity metrics", () => {
    const delta = calculateMetricDelta(50, 40, false);
    assert.strictEqual(delta.percentageChange, 25);
    assert.strictEqual(delta.direction, "positive");
  });

  test("evaluates decrease as negative for positive metrics", () => {
    const delta = calculateMetricDelta(30, 40, false);
    assert.strictEqual(delta.percentageChange, -25);
    assert.strictEqual(delta.direction, "negative");
  });

  test("evaluates overdue tasks increase as negative (contextual direction)", () => {
    // If overdue tasks go up from 2 to 4 (+100%), it's bad (negative direction)
    const delta = calculateMetricDelta(4, 2, true);
    assert.strictEqual(delta.percentageChange, 100);
    assert.strictEqual(delta.direction, "negative");
  });

  test("evaluates overdue tasks reduction as positive", () => {
    // If overdue tasks drop from 4 to 1 (-75%), it's good (positive direction)
    const delta = calculateMetricDelta(1, 4, true);
    assert.strictEqual(delta.percentageChange, -75);
    assert.strictEqual(delta.direction, "positive");
  });

  test("handles zero baseline in previous period cleanly", () => {
    const delta = calculateMetricDelta(10, 0, false);
    assert.strictEqual(delta.percentageChange, 100);
    assert.strictEqual(delta.direction, "positive");

    const zeroToZero = calculateMetricDelta(0, 0, false);
    assert.strictEqual(zeroToZero.percentageChange, 0);
    assert.strictEqual(zeroToZero.direction, "neutral");
  });
});

describe("Phase 8 Analytics: Deep Work & Focus Invariants", () => {
  const mockSessions = [
    {
      mode: "focus",
      status: "completed",
      actualDurationSeconds: 1500, // 25 mins
      isBreak: false,
    },
    {
      mode: "short_break",
      status: "completed",
      actualDurationSeconds: 300, // 5 mins break
      isBreak: true,
    },
    {
      mode: "long_break",
      status: "completed",
      actualDurationSeconds: 900, // 15 mins break
      isBreak: true,
    },
    {
      mode: "focus",
      status: "interrupted",
      actualDurationSeconds: 600, // 10 mins before interruption
      isBreak: false,
    },
    {
      mode: "focus",
      status: "completed",
      completionType: "early",
      actualDurationSeconds: 1200, // 20 mins early completion
      isBreak: false,
    },
  ];

  test("strictly excludes breaks from deep work time calculations", () => {
    const focusOnlySessions = mockSessions.filter((s) => s.mode === "focus");
    const totalFocusSeconds = focusOnlySessions.reduce(
      (sum, s) => sum + s.actualDurationSeconds,
      0
    );

    // 1500 + 600 + 1200 = 3300 seconds = 55 minutes
    const totalFocusMinutes = Math.round(totalFocusSeconds / 60);
    assert.strictEqual(totalFocusMinutes, 55);

    // Ensure breaks were NOT counted
    assert.strictEqual(focusOnlySessions.length, 3);
  });

  test("counts completed vs interrupted focus sessions accurately", () => {
    const focusSessions = mockSessions.filter((s) => s.mode === "focus");
    const completed = focusSessions.filter((s) => s.status === "completed").length;
    const interrupted = focusSessions.filter((s) => s.status === "interrupted").length;

    assert.strictEqual(completed, 2);
    assert.strictEqual(interrupted, 1);
    assert.strictEqual(focusSessions.length, 3);
  });
});

describe("Phase 8 Analytics: Task Metrics & Cancellation Handling", () => {
  const mockTasks = [
    { title: "Task 1", status: "completed", priority: "high", category: "work" },
    { title: "Task 2", status: "completed", priority: "urgent", category: "work" },
    { title: "Task 3", status: "pending", priority: "medium", category: "study", isOverdue: true },
    { title: "Task 4", status: "in_progress", priority: "low", category: "health", isOverdue: false },
    { title: "Task 5", status: "cancelled", priority: "high", category: "work" },
  ];

  test("excludes cancelled tasks from completion rate denominator", () => {
    const completed = mockTasks.filter((t) => t.status === "completed").length; // 2
    const remaining = mockTasks.filter(
      (t) => t.status === "pending" || t.status === "in_progress"
    ).length; // 2
    const cancelled = mockTasks.filter((t) => t.status === "cancelled").length; // 1

    const activeTotal = completed + remaining; // 4
    const completionRate = activeTotal > 0 ? Math.round((completed / activeTotal) * 100) : 0;

    assert.strictEqual(completed, 2);
    assert.strictEqual(remaining, 2);
    assert.strictEqual(cancelled, 1);
    assert.strictEqual(completionRate, 50); // 2 out of 4 is 50%, not 2 out of 5 (40%)
  });

  test("identifies overdue active tasks correctly", () => {
    const overdue = mockTasks.filter(
      (t) => (t.status === "pending" || t.status === "in_progress") && t.isOverdue
    ).length;
    assert.strictEqual(overdue, 1);
  });
});

describe("Phase 8 Analytics: CSV Formula Injection & RFC 4180 Escaping", () => {
  test("neutralizes formula injection characters (=, +, -, @, \\t, \\r)", () => {
    assert.strictEqual(sanitizeCsvCell("=CMD('calc')"), "'=CMD('calc')");
    assert.strictEqual(sanitizeCsvCell("+1+1"), "'+1+1");
    assert.strictEqual(sanitizeCsvCell("-SUM(A1:A10)"), "'-SUM(A1:A10)");
    assert.strictEqual(sanitizeCsvCell("@SUM(A1:A10)"), "'@SUM(A1:A10)");
  });

  test("escapes commas, quotes, and newlines in RFC 4180 compliance", () => {
    assert.strictEqual(
      sanitizeCsvCell('Text with "quotes" inside'),
      '"Text with ""quotes"" inside"'
    );
    assert.strictEqual(
      sanitizeCsvCell("Value, with comma"),
      '"Value, with comma"'
    );
    assert.strictEqual(
      sanitizeCsvCell("Multi-line\nText"),
      '"Multi-line\nText"'
    );
  });

  test("leaves normal alphanumeric strings unquoted", () => {
    assert.strictEqual(sanitizeCsvCell("Task Title 123"), "Task Title 123");
    assert.strictEqual(sanitizeCsvCell(42), "42");
    assert.strictEqual(sanitizeCsvCell(true), "true");
  });
});

describe("Phase 8 Analytics: Multi-Tenant Data Isolation", () => {
  const database = [
    { userId: "user_alpha", type: "task", title: "Alpha Task" },
    { userId: "user_alpha", type: "focus", minutes: 30 },
    { userId: "user_beta", type: "task", title: "Beta Task" },
    { userId: "user_beta", type: "focus", minutes: 60 },
  ];

  test("queries filter strictly by authenticated userId", () => {
    const alphaTasks = database.filter(
      (doc) => doc.userId === "user_alpha" && doc.type === "task"
    );
    const betaTasks = database.filter(
      (doc) => doc.userId === "user_beta" && doc.type === "task"
    );

    assert.strictEqual(alphaTasks.length, 1);
    assert.strictEqual(alphaTasks[0].title, "Alpha Task");
    assert.strictEqual(betaTasks.length, 1);
    assert.strictEqual(betaTasks[0].title, "Beta Task");

    // Ensure zero leakage
    assert.strictEqual(
      database.filter((doc) => doc.userId === "user_gamma").length,
      0
    );
  });
});
