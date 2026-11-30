import { z } from "zod";

export const subtaskInputSchema = z.object({
  _id: z.string().optional(),
  title: z.string().trim().min(1, "Subtask title is required").max(200, "Subtask title too long"),
  isCompleted: z.boolean().default(false),
  completedAt: z.string().nullable().optional(),
});

export const subtaskUpdateSchema = z.object({
  title: z.string().trim().min(1, "Subtask title is required").max(200, "Subtask title too long").optional(),
  isCompleted: z.boolean().optional(),
});

export const createTaskSchema = z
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

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(250, "Title cannot exceed 250 characters").optional(),
    description: z.string().trim().max(2000, "Description cannot exceed 2000 characters").optional(),
    status: z
      .enum(["todo", "in_progress", "completed", "cancelled", "pending"])
      .optional()
      .transform((val) => (val === "pending" ? "todo" : val)),
    priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
    category: z.string().trim().min(1).max(50).optional(),
    tags: z
      .array(z.string().trim().max(30, "Tag cannot exceed 30 characters"))
      .max(20, "Cannot add more than 20 tags")
      .optional(),
    dueDateKey: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Due date key must be in YYYY-MM-DD format")
      .nullable()
      .optional(),
    dueAt: z.string().nullable().optional(),
    scheduledStartAt: z.string().nullable().optional(),
    scheduledEndAt: z.string().nullable().optional(),
    completedAt: z.string().nullable().optional(),
    subtasks: z.array(subtaskInputSchema).max(50, "Cannot add more than 50 subtasks").optional(),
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

export const taskQuerySchema = z.object({
  search: z.string().optional(),
  status: z
    .enum(["all", "todo", "in_progress", "completed", "cancelled", "pending"])
    .optional()
    .transform((val) => (val === "pending" ? "todo" : val)),
  priority: z.enum(["all", "low", "medium", "high", "urgent"]).optional(),
  category: z.string().optional(),
  tag: z.string().optional(),
  view: z.enum(["all", "today", "upcoming", "overdue", "completed", "in_progress"]).default("all"),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sortBy: z.enum(["createdAt", "dueAt", "priority", "title", "updatedAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  timezone: z.string().default("Asia/Kolkata"),
});

export type SubtaskInput = z.input<typeof subtaskInputSchema>;
export type SubtaskUpdateInput = z.input<typeof subtaskUpdateSchema>;
export type CreateTaskInput = z.input<typeof createTaskSchema>;
export type UpdateTaskInput = z.input<typeof updateTaskSchema>;
export type TaskQueryParams = z.infer<typeof taskQuerySchema>;
