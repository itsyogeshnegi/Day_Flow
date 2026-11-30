import { z } from "zod";

export const startFocusSessionSchema = z.object({
  taskId: z.string().nullable().optional(),
  mode: z.enum(["focus", "short_break", "long_break"]).default("focus"),
  durationMinutes: z.number().int().min(1).max(180).optional(),
  plannedDurationSeconds: z.number().int().min(10).max(180 * 60).optional(),
  actualDurationSeconds: z.number().int().min(0).optional(),
  startedAt: z.string().optional(),
  notes: z.string().max(1000).optional(),
});

export const sessionActionSchema = z.object({
  notes: z.string().max(1000).optional(),
});

export const updateFocusSettingsSchema = z.object({
  focusDuration: z.number().int().min(1).max(180),
  shortBreakDuration: z.number().int().min(1).max(60),
  longBreakDuration: z.number().int().min(1).max(60),
  longBreakInterval: z.number().int().min(1).max(12),
  autoStartBreaks: z.boolean().optional(),
  autoStartFocus: z.boolean().optional(),
  soundEnabled: z.boolean().optional(),
  notificationEnabled: z.boolean().optional(),
});

export const focusQuerySchema = z.object({
  mode: z.enum(["focus", "short_break", "long_break"]).optional(),
  status: z.enum(["running", "paused", "completed", "interrupted", "skipped", "abandoned"]).optional(),
  taskId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20).optional(),
  page: z.coerce.number().int().min(1).default(1).optional(),
});

export const createFocusSessionSchema = startFocusSessionSchema;

export const updateFocusSessionSchema = z.object({
  actualDurationSeconds: z.number().int().min(0).optional(),
  endedAt: z.string().datetime().optional(),
  status: z.enum(["running", "paused", "completed", "interrupted", "skipped", "abandoned"]).optional(),
  notes: z.string().optional(),
});

export type StartFocusSessionInput = z.infer<typeof startFocusSessionSchema>;
export type SessionActionInput = z.infer<typeof sessionActionSchema>;
export type UpdateFocusSettingsInput = z.infer<typeof updateFocusSettingsSchema>;
export type FocusQueryInput = z.infer<typeof focusQuerySchema>;
export type CreateFocusSessionInput = z.infer<typeof createFocusSessionSchema>;
export type UpdateFocusSessionInput = z.infer<typeof updateFocusSessionSchema>;
