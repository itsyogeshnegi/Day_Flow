import { z } from "zod";

export const analyticsQuerySchema = z.object({
  period: z
    .enum([
      "today",
      "last_7_days",
      "last_30_days",
      "this_week",
      "last_week",
      "this_month",
      "last_month",
      "custom",
    ])
    .default("last_7_days"),
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "From date must be formatted YYYY-MM-DD")
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "To date must be formatted YYYY-MM-DD")
    .optional(),
  timezone: z.string().trim().default("Asia/Kolkata"),
  compare: z
    .preprocess((val) => (val === "false" || val === false ? false : true), z.boolean())
    .default(true),
});

export const analyticsExportSchema = analyticsQuerySchema.extend({
  type: z
    .enum(["tasks", "habits", "focus", "daily_activity", "combined_summary"])
    .default("combined_summary"),
  format: z.enum(["csv"]).default("csv"),
});

export type AnalyticsQueryInput = z.infer<typeof analyticsQuerySchema>;
export type AnalyticsExportInput = z.infer<typeof analyticsExportSchema>;
