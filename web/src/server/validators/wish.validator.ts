import { z } from "zod";

export const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

function isSafeOptionalHttpUrl(value: string): boolean {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const wishTypeSchema = z.enum(["big", "small"]);
export const wishStatusSchema = z.enum(["dreaming", "saving", "achieved"]);
export const wishPrioritySchema = z.enum(["low", "medium", "high"]);

export const createWishSchema = z.object({
  title: z.string().trim().min(1, "Wish title is required").max(160),
  type: wishTypeSchema.optional().default("small"),
  description: z.string().trim().max(1000).optional().default(""),
  url: z
    .string()
    .trim()
    .max(600)
    .optional()
    .default("")
    .refine(isSafeOptionalHttpUrl, "URL must start with http:// or https://"),
  startedDateKey: z.string().regex(dateKeyRegex, "Started date must be in YYYY-MM-DD format"),
  status: wishStatusSchema.optional().default("dreaming"),
  priority: wishPrioritySchema.optional().default("medium"),
  estimatedCost: z.coerce
    .number()
    .min(0)
    .max(1_000_000_000)
    .nullable()
    .optional()
    .default(null),
});

export const updateWishSchema = createWishSchema.partial();

export const wishQuerySchema = z.object({
  type: z.enum(["all", "big", "small"]).optional().default("all"),
  status: z.enum(["all", "dreaming", "saving", "achieved"]).optional().default("all"),
  search: z.string().trim().max(100).optional(),
});

export type CreateWishInput = z.infer<typeof createWishSchema>;
export type UpdateWishInput = z.infer<typeof updateWishSchema>;
export type WishQueryInput = z.infer<typeof wishQuerySchema>;
