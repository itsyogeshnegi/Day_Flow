import { z } from "zod";

export const createInterviewQuestionSchema = z.object({
  title: z.string().trim().min(1, "Question title is required").max(250),
  question: z.string().trim().min(1, "Question content is required"),
  answerMarkdown: z.string().default(""),
  technology: z.string().trim().min(1).default("JavaScript"),
  topic: z.string().trim().default("General"),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("intermediate"),
  tags: z.array(z.string().trim()).default([]),
  codeExample: z.string().nullable().optional(),
  isBookmarked: z.boolean().default(false),
  reviewStatus: z
    .enum(["not_started", "learning", "needs_revision", "mastered"])
    .default("not_started"),
  nextReviewAt: z.string().nullable().optional(),
});

export const updateInterviewQuestionSchema = createInterviewQuestionSchema.partial().extend({
  isArchived: z.boolean().optional(),
  lastReviewedAt: z.string().nullable().optional(),
});

export const reviewQuestionSchema = z.object({
  reviewStatus: z.enum(["not_started", "learning", "needs_revision", "mastered"]),
  nextReviewAt: z.string().nullable().optional(),
});

export const questionQuerySchema = z.object({
  technology: z.string().optional(),
  topic: z.string().optional(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  search: z.string().optional(),
  tag: z.string().optional(),
  isBookmarked: z.preprocess((val) => (val === "true" ? true : val === "false" ? false : val), z.boolean().optional()),
  isArchived: z.preprocess((val) => (val === "true" ? true : val === "false" ? false : val), z.boolean().optional()),
  reviewStatus: z.enum(["not_started", "learning", "needs_revision", "mastered"]).optional(),
  sortBy: z.enum(["updatedAt", "createdAt", "title", "difficulty", "lastReviewedAt", "nextReviewAt"]).default("updatedAt").optional(),
  sortOrder: z.enum(["asc", "desc"]).default("desc").optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20).optional(),
  page: z.coerce.number().int().min(1).default(1).optional(),
});

export type CreateInterviewQuestionInput = z.input<typeof createInterviewQuestionSchema>;
export type UpdateInterviewQuestionInput = z.input<typeof updateInterviewQuestionSchema>;
export type ReviewQuestionInput = z.infer<typeof reviewQuestionSchema>;
export type QuestionQueryInput = z.infer<typeof questionQuerySchema>;
