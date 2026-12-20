import { z } from "zod";

export const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

export const shoppingCategorySchema = z.enum([
  "groceries",
  "medicines",
  "household",
  "electronics",
  "personal",
  "other",
]);

export const shoppingItemInputSchema = z.object({
  _id: z.string().optional(),
  name: z.string().trim().min(1, "Item name is required").max(160),
  quantity: z.string().trim().max(60).optional().default(""),
  estimatedPrice: z.coerce.number().min(0).max(10_000_000).nullable().optional().default(null),
  checked: z.boolean().optional().default(false),
});

export const createShoppingListSchema = z.object({
  title: z.string().trim().min(1, "List name is required").max(140),
  dateKey: z.string().regex(dateKeyRegex, "Date must be in YYYY-MM-DD format"),
  category: shoppingCategorySchema.optional().default("groceries"),
  items: z.array(shoppingItemInputSchema).max(150).optional().default([]),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const updateShoppingListSchema = createShoppingListSchema.partial();

export const shoppingQuerySchema = z.object({
  category: z.enum(["all", "groceries", "medicines", "household", "electronics", "personal", "other"]).optional().default("all"),
  status: z.enum(["all", "active", "completed"]).optional().default("all"),
  search: z.string().trim().max(100).optional(),
});

export const addShoppingItemSchema = shoppingItemInputSchema;

export const toggleShoppingItemSchema = z.object({
  checked: z.boolean(),
});

export type CreateShoppingListInput = z.infer<typeof createShoppingListSchema>;
export type UpdateShoppingListInput = z.infer<typeof updateShoppingListSchema>;
export type ShoppingQueryInput = z.infer<typeof shoppingQuerySchema>;
