import { z } from "zod";

const safeUrlRefine = (val: string) => {
  if (!val) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

export const createCredentialSchema = z.object({
  platform: z
    .string()
    .trim()
    .min(1, "Platform name is required")
    .max(120, "Platform name cannot exceed 120 characters"),
  label: z.string().trim().max(120).optional().default(""),
  category: z
    .enum(["work", "personal", "banking", "cloud", "social", "shopping", "other"])
    .optional()
    .default("work"),
  usernameOrId: z
    .string()
    .trim()
    .min(1, "Credential ID / Username / Email is required")
    .max(250, "Credential ID cannot exceed 250 characters"),
  password: z
    .string()
    .min(1, "Password is required")
    .max(500, "Password cannot exceed 500 characters"),
  websiteUrl: z
    .string()
    .trim()
    .max(300)
    .refine(safeUrlRefine, "Login URL must start with http:// or https://")
    .optional()
    .default(""),
  notes: z.string().trim().max(2000).optional().default(""),
  color: z.string().trim().max(30).optional().default("#6366f1"),
  isFavorite: z.boolean().optional().default(false),
});

export const updateCredentialSchema = createCredentialSchema.partial().extend({
  password: z
    .string()
    .min(1, "Password cannot be empty")
    .max(500, "Password cannot exceed 500 characters")
    .optional(),
});

export const credentialQuerySchema = z.object({
  category: z
    .enum(["all", "work", "personal", "banking", "cloud", "social", "shopping", "other"])
    .optional()
    .default("all"),
  search: z.string().optional(),
});

export type CreateCredentialInput = z.infer<typeof createCredentialSchema>;
export type UpdateCredentialInput = z.infer<typeof updateCredentialSchema>;
