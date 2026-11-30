import { z } from "zod";

export const createCardSchema = z.object({
  nickname: z
    .string()
    .trim()
    .min(1, "Card nickname cannot be empty")
    .max(100, "Nickname cannot exceed 100 characters"),
  cardholderName: z
    .string()
    .trim()
    .min(1, "Cardholder name cannot be empty")
    .max(120, "Cardholder name cannot exceed 120 characters"),
  bankName: z
    .string()
    .trim()
    .min(1, "Bank name cannot be empty")
    .max(100, "Bank name cannot exceed 100 characters"),
  cardType: z
    .enum(["credit", "debit", "virtual", "prepaid"])
    .optional()
    .default("credit"),
  network: z
    .enum(["visa", "mastercard", "amex", "rupay", "discover", "other"])
    .optional()
    .default("visa"),
  cardNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s+/g, ""))
    .refine((v) => /^\d{12,19}$/.test(v), "Card number must be 12 to 19 digits"),
  expiryMonth: z
    .string()
    .trim()
    .refine((v) => /^(0[1-9]|1[0-2])$/.test(v), "Expiry month must be 01-12"),
  expiryYear: z
    .string()
    .trim()
    .refine((v) => /^(\d{2}|\d{4})$/.test(v), "Expiry year must be YY or YYYY"),
  cvv: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{3,4}$/.test(v), "CVV must be 3 or 4 digits")
    .optional()
    .default(""),
  billingCycleDay: z.coerce.number().int().min(1).max(31).nullable().optional(),
  creditLimit: z.coerce.number().min(0).max(100000000).nullable().optional(),
  color: z.string().trim().max(30).optional().default("#4F46E5"),
  isDefault: z.boolean().optional().default(false),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const updateCardSchema = createCardSchema.partial();

export const cardQuerySchema = z.object({
  cardType: z.enum(["all", "credit", "debit", "virtual", "prepaid"]).optional().default("all"),
  search: z.string().optional(),
});

export type CreateCardInput = z.infer<typeof createCardSchema>;
export type UpdateCardInput = z.infer<typeof updateCardSchema>;
