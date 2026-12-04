import { z } from "zod";

export const monthKeyRegex = /^\d{4}-\d{2}$/;
export const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

export const createCashflowEntrySchema = z.object({
  monthKey: z
    .string()
    .regex(monthKeyRegex, "Month must be in YYYY-MM format")
    .optional(),
  type: z.enum(["salary", "freelance", "extra_income", "expense", "investment", "saving"]),
  title: z
    .string()
    .trim()
    .min(1, "Title cannot be empty")
    .max(150, "Title cannot exceed 150 characters"),
  sourceOrClient: z.string().trim().max(120).optional().default(""),
  category: z.string().trim().max(60).optional().default("General"),
  amount: z.coerce
    .number()
    .min(0, "Amount cannot be negative")
    .max(100000000, "Amount is too large"),
  currency: z.string().trim().min(1).max(10).optional().default("INR"),
  dateKey: z.string().regex(dateKeyRegex, "Date must be in YYYY-MM-DD format"),
  status: z.enum(["received", "expected", "paid", "planned"]).optional().default("received"),
  isRecurring: z.boolean().optional().default(false),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const updateCashflowEntrySchema = createCashflowEntrySchema.partial();

export const upsertCashflowPlanSchema = z.object({
  monthKey: z.string().regex(monthKeyRegex, "Month must be in YYYY-MM format"),
  monthlySalaryTarget: z.coerce.number().min(0).max(100000000).optional().default(0),
  savingsTarget: z.coerce.number().min(0).max(100000000).optional().default(0),
  currency: z.string().trim().min(1).max(10).optional().default("INR"),
  notes: z.string().trim().max(1000).optional().default(""),
});

export type CreateCashflowEntryInput = z.infer<typeof createCashflowEntrySchema>;
export type UpdateCashflowEntryInput = z.infer<typeof updateCashflowEntrySchema>;
export type UpsertCashflowPlanInput = z.infer<typeof upsertCashflowPlanSchema>;
