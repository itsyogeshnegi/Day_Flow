import { test, describe } from "node:test";
import assert from "node:assert";
import { z } from "zod";

// Schema definition under test
const subtaskInputSchema = z.object({
  _id: z.string().optional(),
  title: z.string().trim().min(1, "Subtask title is required").max(200, "Subtask title too long"),
  isCompleted: z.boolean().default(false),
  completedAt: z.string().nullable().optional(),
});

const createTaskSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(250, "Title cannot exceed 250 characters"),
    description: z.string().trim().max(2000, "Description cannot exceed 2000 characters").optional().default(""),
    status: z
      .enum(["todo", "in_progress", "completed", "cancelled", "pending"])
      .default("todo")
      .transform((val) => (val === "pending" ? "todo" : val)),
    priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
    category: z.string().trim().min(1).max(50).default("work"),
    tags: z
      .array(z.string().trim().max(30, "Tag cannot exceed 30 characters"))
      .max(20, "Cannot add more than 20 tags")
      .default([]),
    dueDateKey: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Due date key must be in YYYY-MM-DD format")
      .nullable()
      .optional(),
    dueAt: z.string().nullable().optional(),
    scheduledStartAt: z.string().nullable().optional(),
    scheduledEndAt: z.string().nullable().optional(),
    subtasks: z.array(subtaskInputSchema).max(50, "Cannot add more than 50 subtasks").default([]),
  })
  .refine(
    (data) => {
      if (data.scheduledStartAt && data.scheduledEndAt) {
        return new Date(data.scheduledEndAt).getTime() >= new Date(data.scheduledStartAt).getTime();
      }
      return true;
    },
    {
      message: "Scheduled end time cannot be earlier than scheduled start time",
      path: ["scheduledEndAt"],
    }
  );

describe("Task Validation Schema Tests", () => {
  test("Valid task passes validation with defaults", () => {
    const input = {
      title: "Architect Distributed Queue",
      priority: "urgent",
      category: "work",
    };
    const parsed = createTaskSchema.safeParse(input);
    assert.strictEqual(parsed.success, true);
    if (parsed.success) {
      assert.strictEqual(parsed.data.title, "Architect Distributed Queue");
      assert.strictEqual(parsed.data.status, "todo");
      assert.strictEqual(parsed.data.priority, "urgent");
      assert.deepStrictEqual(parsed.data.tags, []);
      assert.deepStrictEqual(parsed.data.subtasks, []);
    }
  });

  test("Transforms legacy 'pending' status to 'todo'", () => {
    const input = {
      title: "Refactor Auth Middleware",
      status: "pending",
    };
    const parsed = createTaskSchema.safeParse(input);
    assert.strictEqual(parsed.success, true);
    if (parsed.success) {
      assert.strictEqual(parsed.data.status, "todo");
    }
  });

  test("Fails when title is empty or missing", () => {
    const input = {
      title: "   ",
    };
    const parsed = createTaskSchema.safeParse(input);
    assert.strictEqual(parsed.success, false);
    assert(parsed.error.issues.some((e) => e.path.includes("title")));
  });

  test("Fails when title exceeds 250 characters", () => {
    const input = {
      title: "a".repeat(251),
    };
    const parsed = createTaskSchema.safeParse(input);
    assert.strictEqual(parsed.success, false);
  });

  test("Fails when priority is invalid", () => {
    const input = {
      title: "Invalid Priority Task",
      priority: "critical_mega",
    };
    const parsed = createTaskSchema.safeParse(input);
    assert.strictEqual(parsed.success, false);
  });

  test("Fails when status is invalid", () => {
    const input = {
      title: "Invalid Status Task",
      status: "deleted_forever",
    };
    const parsed = createTaskSchema.safeParse(input);
    assert.strictEqual(parsed.success, false);
  });

  test("Fails when dueDateKey format is not YYYY-MM-DD", () => {
    const input = {
      title: "Bad Date Format",
      dueDateKey: "21-11-2026",
    };
    const parsed = createTaskSchema.safeParse(input);
    assert.strictEqual(parsed.success, false);
  });

  test("Fails when scheduledEndAt is earlier than scheduledStartAt", () => {
    const input = {
      title: "Time Travel Task",
      scheduledStartAt: "2026-11-21T18:00:00Z",
      scheduledEndAt: "2026-11-21T17:00:00Z",
    };
    const parsed = createTaskSchema.safeParse(input);
    assert.strictEqual(parsed.success, false);
    assert(parsed.error.issues.some((e) => e.message.includes("Scheduled end time cannot be earlier")));
  });

  test("Succeeds when scheduledEndAt is equal to or after scheduledStartAt", () => {
    const input = {
      title: "Valid Scheduled Task",
      scheduledStartAt: "2026-11-21T17:00:00Z",
      scheduledEndAt: "2026-11-21T19:00:00Z",
    };
    const parsed = createTaskSchema.safeParse(input);
    assert.strictEqual(parsed.success, true);
  });

  test("Validates subtasks structure", () => {
    const input = {
      title: "Task with subtasks",
      subtasks: [
        { title: "Subtask 1", isCompleted: true },
        { title: "Subtask 2", isCompleted: false },
      ],
    };
    const parsed = createTaskSchema.safeParse(input);
    assert.strictEqual(parsed.success, true);
    if (parsed.success) {
      assert.strictEqual(parsed.data.subtasks.length, 2);
      assert.strictEqual(parsed.data.subtasks[0].isCompleted, true);
    }
  });

  test("Fails when subtask title is empty", () => {
    const input = {
      title: "Task with empty subtask",
      subtasks: [{ title: "" }],
    };
    const parsed = createTaskSchema.safeParse(input);
    assert.strictEqual(parsed.success, false);
  });
});
