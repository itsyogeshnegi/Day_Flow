import { z } from "zod";

export const scheduleConfigSchema = z.object({
  type: z.enum(["daily", "selected_days"]).default("daily"),
  daysOfWeek: z
    .array(z.number().int().min(0).max(6))
    .min(1, "At least one day must be selected")
    .default([0, 1, 2, 3, 4, 5, 6]),
});

// Allow both object config and legacy string shorthand
export const scheduleInputSchema = z.union([
  scheduleConfigSchema,
  z.enum(["daily", "weekdays", "weekends", "custom"]).transform((val) => {
    switch (val) {
      case "daily":
        return { type: "daily" as const, daysOfWeek: [0, 1, 2, 3, 4, 5, 6] };
      case "weekdays":
        return { type: "selected_days" as const, daysOfWeek: [1, 2, 3, 4, 5] };
      case "weekends":
        return { type: "selected_days" as const, daysOfWeek: [0, 6] };
      default:
        return { type: "daily" as const, daysOfWeek: [0, 1, 2, 3, 4, 5, 6] };
    }
  }),
]);

export const createHabitSchema = z
  .object({
    name: z.string().trim().min(1, "Habit name is required").max(150, "Name cannot exceed 150 characters"),
    description: z.string().trim().max(1000, "Description cannot exceed 1000 characters").optional().default(""),
    category: z.string().trim().min(1).max(50).default("Personal"),
    icon: z.string().trim().default("Flame"),
    color: z.string().trim().default("#3b82f6"),
    schedule: scheduleInputSchema.default({ type: "daily", daysOfWeek: [0, 1, 2, 3, 4, 5, 6] }),
    startDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Start date must be YYYY-MM-DD format"),
    endDateKey: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "End date must be YYYY-MM-DD format")
      .nullable()
      .optional(),
    reminderEnabled: z.boolean().default(false),
    reminderTimeLocal: z
      .string()
      .regex(/^\d{2}:\d{2}$/, "Reminder time must be in HH:MM format")
      .nullable()
      .optional()
      .default("09:00"),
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

export const updateHabitSchema = z
  .object({
    name: z.string().trim().min(1, "Habit name cannot be empty").max(150).optional(),
    description: z.string().trim().max(1000).optional(),
    category: z.string().trim().min(1).max(50).optional(),
    icon: z.string().trim().optional(),
    color: z.string().trim().optional(),
    schedule: scheduleInputSchema.optional(),
    startDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    endDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
    reminderEnabled: z.boolean().optional(),
    reminderTimeLocal: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  })
  .refine(
    (data) => {
      if (data.startDateKey && data.endDateKey) {
        return data.endDateKey >= data.startDateKey;
      }
      return true;
    },
    {
      message: "End date cannot be earlier than start date",
      path: ["endDateKey"],
    }
  );

export const habitQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  category: z.string().optional(),
  archived: z
    .enum(["true", "false", "all"])
    .optional()
    .default("false"),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  sortBy: z.enum(["createdAt", "name", "streakCurrent", "totalCompletions"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
  timezone: z.string().default("Asia/Kolkata"),
});

export const logHabitSchema = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date key must be in YYYY-MM-DD format"),
  status: z.enum(["completed", "skipped", "missed"]).default("completed"),
});

export type CreateHabitInput = z.infer<typeof createHabitSchema>;
export type UpdateHabitInput = z.infer<typeof updateHabitSchema>;
export type HabitQueryParams = z.infer<typeof habitQuerySchema>;
export type LogHabitInput = z.infer<typeof logHabitSchema>;
