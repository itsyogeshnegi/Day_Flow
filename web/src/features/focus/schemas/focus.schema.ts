import { z } from "zod";

export const startFocusSessionFormSchema = z.object({
  taskId: z.string().nullable().optional(),
  mode: z.enum(["focus", "short_break", "long_break"]).default("focus"),
  durationMinutes: z.number().int().min(1).max(180).optional(),
  notes: z.string().max(1000).optional(),
});

export const focusSettingsFormSchema = z.object({
  focusDuration: z.number().int().min(1).max(180),
  shortBreakDuration: z.number().int().min(1).max(60),
  longBreakDuration: z.number().int().min(1).max(60),
  longBreakInterval: z.number().int().min(1).max(12),
  autoStartBreaks: z.boolean().default(false),
  autoStartFocus: z.boolean().default(false),
  soundEnabled: z.boolean().default(true),
  notificationEnabled: z.boolean().default(true),
});

export type StartFocusSessionFormValues = z.infer<typeof startFocusSessionFormSchema>;
export type FocusSettingsFormValues = z.infer<typeof focusSettingsFormSchema>;
