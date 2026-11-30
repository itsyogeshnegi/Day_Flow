import { z } from "zod";

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

export const createSubscriptionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Subscription name cannot be empty")
    .max(150, "Subscription name cannot exceed 150 characters"),
  provider: z.string().trim().max(100).optional().default(""),
  category: z.string().trim().max(60).optional().default("SaaS"),
  amount: z.coerce
    .number()
    .min(0, "Amount cannot be negative")
    .max(10000000, "Amount is too large"),
  currency: z.string().trim().min(1).max(10).optional().default("INR"),
  billingCycle: z
    .enum(["weekly", "monthly", "quarterly", "yearly", "custom"])
    .optional()
    .default("monthly"),
  startDateKey: z
    .string()
    .regex(dateKeyRegex, "Start date must be in YYYY-MM-DD format"),
  nextBillingDateKey: z
    .string()
    .regex(dateKeyRegex, "Next billing date must be in YYYY-MM-DD format"),
  endDateKey: z
    .string()
    .regex(dateKeyRegex, "End date must be in YYYY-MM-DD format")
    .nullable()
    .optional(),
  reminderEnabled: z.boolean().optional().default(true),
  reminderDaysBefore: z
    .array(z.number().int().min(0).max(90))
    .optional()
    .default([1, 3]),
  autoRenew: z.boolean().optional().default(true),
  status: z
    .enum(["active", "trial", "paused", "cancelled"])
    .optional()
    .default("active"),
  cardId: z.string().trim().nullable().optional(),
  paymentMethodLabel: z.string().trim().max(120).optional().default(""),
  websiteUrl: z.string().trim().max(300).optional().default(""),
  notes: z.string().trim().max(1000).optional().default(""),
  color: z.string().trim().max(30).optional().default("#6366f1"),
});

export const updateSubscriptionSchema = createSubscriptionSchema.partial();

export const subscriptionQuerySchema = z.object({
  status: z.enum(["all", "active", "trial", "paused", "cancelled"]).optional().default("all"),
  category: z.string().optional(),
  search: z.string().optional(),
});

export type CreateSubscriptionInput = z.infer<typeof createSubscriptionSchema>;
export type UpdateSubscriptionInput = z.infer<typeof updateSubscriptionSchema>;
