import { z } from "zod";

export const createNoteSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(250),
  description: z.string().trim().max(1000).optional().default(""),
  category: z.string().trim().min(1).default("JavaScript"),
  contentMarkdown: z.string().default(""),
  tags: z.array(z.string().trim()).default([]),
  noteType: z
    .enum([
      "concept",
      "cheatsheet",
      "system_design",
      "code_snippet",
      "summary",
      "tutorial",
      "snippet",
      "other",
    ])
    .default("concept"),
  isPinned: z.boolean().default(false),
  isBookmarked: z.boolean().default(false),
  status: z.enum(["draft", "published"]).default("published"),
  reviewStatus: z
    .enum(["not_started", "learning", "needs_revision", "mastered"])
    .default("not_started"),
  nextReviewAt: z.string().nullable().optional(),
});

export const updateNoteSchema = createNoteSchema.partial().extend({
  isArchived: z.boolean().optional(),
  lastReviewedAt: z.string().nullable().optional(),
});

export const noteQuerySchema = z.object({
  category: z.string().optional(),
  search: z.string().optional(),
  tag: z.string().optional(),
  noteType: z
    .enum([
      "concept",
      "cheatsheet",
      "system_design",
      "code_snippet",
      "summary",
      "tutorial",
      "snippet",
      "other",
    ])
    .optional(),
  isPinned: z.preprocess((val) => (val === "true" ? true : val === "false" ? false : val), z.boolean().optional()),
  isBookmarked: z.preprocess((val) => (val === "true" ? true : val === "false" ? false : val), z.boolean().optional()),
  isArchived: z.preprocess((val) => (val === "true" ? true : val === "false" ? false : val), z.boolean().optional()),
  reviewStatus: z.enum(["not_started", "learning", "needs_revision", "mastered"]).optional(),
  sortBy: z.enum(["updatedAt", "createdAt", "title", "lastReviewedAt", "nextReviewAt"]).default("updatedAt").optional(),
  sortOrder: z.enum(["asc", "desc"]).default("desc").optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20).optional(),
  page: z.coerce.number().int().min(1).default(1).optional(),
});

export type CreateNoteInput = z.input<typeof createNoteSchema>;
export type UpdateNoteInput = z.input<typeof updateNoteSchema>;
export type NoteQueryInput = z.infer<typeof noteQuerySchema>;
