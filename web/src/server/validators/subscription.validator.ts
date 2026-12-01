import { z } from "zod";

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

const subscriptionBaseSchema = z.object({
  kind: z.enum(["subscription", "emi"]).optional().default("subscription"),
  name: z
    .string()
    .trim()
    .min(1, "Name cannot be empty")
    .max(150, "Name cannot exceed 150 characters"),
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
  emiTotalInstallments: z.coerce.number().int().min(1).max(600).nullable().optional(),
  emiPaidInstallments: z.coerce.number().int().min(0).max(600).nullable().optional(),
  emiPrincipalAmount: z.coerce.number().min(0).max(1000000000).nullable().optional(),
  emiInterestRate: z.coerce.number().min(0).max(100).nullable().optional(),
  reminderEnabled: z.boolean().optional().default(true),
  reminderDaysBefore: z
    .array(z.number().int().min(0).max(90))
    .optional()
    .default([1, 3]),
  autoRenew: z.boolean().optional().default(true),
  status: z
    .enum(["active", "trial", "paused", "cancelled", "completed"])
    .optional()
    .default("active"),
  cardId: z.string().trim().nullable().optional(),
  paymentMethodLabel: z.string().trim().max(120).optional().default(""),
  websiteUrl: z.string().trim().max(300).optional().default(""),
  notes: z.string().trim().max(1000).optional().default(""),
  color: z.string().trim().max(30).optional().default("#6366f1"),
});

export const createSubscriptionSchema = subscriptionBaseSchema.refine(
  (data) => {
    if (
      data.emiTotalInstallments != null &&
      data.emiPaidInstallments != null &&
      data.emiPaidInstallments > data.emiTotalInstallments
    ) {
      return false;
    }
    return true;
  },
  {
    message: "Paid installments cannot exceed total tenure",
    path: ["emiPaidInstallments"],
  }
);

export const updateSubscriptionSchema = subscriptionBaseSchema.partial().refine(
  (data) => {
    if (
      data.emiTotalInstallments != null &&
      data.emiPaidInstallments != null &&
      data.emiPaidInstallments > data.emiTotalInstallments
    ) {
      return false;
    }
    return true;
  },
  {
    message: "Paid installments cannot exceed total tenure",
    path: ["emiPaidInstallments"],
  }
);

export const subscriptionQuerySchema = z.object({
  kind: z.enum(["all", "subscription", "emi"]).optional().default("all"),
  status: z.enum(["all", "active", "trial", "paused", "cancelled", "completed"]).optional().default("all"),
  category: z.string().optional(),
  search: z.string().optional(),
});

export type CreateSubscriptionInput = z.infer<typeof createSubscriptionSchema>;
export type UpdateSubscriptionInput = z.infer<typeof updateSubscriptionSchema>;
