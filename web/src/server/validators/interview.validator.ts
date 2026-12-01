import { z } from "zod";

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const interviewRoundSchema = z.object({
  _id: z.string().optional(),
  roundNumber: z.coerce.number().int().min(1).max(30),
  roundName: z.string().trim().min(1, "Round name cannot be empty").max(120),
  dateKey: z
    .string()
    .regex(dateKeyRegex, "Round date must be in YYYY-MM-DD format")
    .nullable()
    .optional(),
  time: z
    .string()
    .trim()
    .refine((val) => !val || timeRegex.test(val), "Time must be in HH:MM format")
    .optional()
    .default(""),
  status: z
    .enum(["scheduled", "passed", "failed", "pending", "cancelled"])
    .optional()
    .default("scheduled"),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const createInterviewSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(1, "Company name is required")
    .max(150, "Company name cannot exceed 150 characters"),
  position: z
    .string()
    .trim()
    .min(1, "Position is required")
    .max(150, "Position cannot exceed 150 characters"),
  interviewDateKey: z
    .string()
    .regex(dateKeyRegex, "Interview date must be in YYYY-MM-DD format"),
  interviewTime: z
    .string()
    .trim()
    .refine((val) => !val || timeRegex.test(val), "Interview time must be in HH:MM format")
    .optional()
    .default(""),
  portalDateKey: z
    .string()
    .regex(dateKeyRegex, "Portal / applied date must be in YYYY-MM-DD format")
    .nullable()
    .optional(),
  sourceType: z
    .enum(["portal", "referral", "recruiter", "direct", "other"])
    .optional()
    .default("portal"),
  referenceOrPortal: z
    .string()
    .trim()
    .max(150, "Reference / Portal cannot exceed 150 characters")
    .optional()
    .default(""),
  jobUrl: z.string().trim().max(400).optional().default(""),
  currentRound: z
    .string()
    .trim()
    .min(1, "Round name is required")
    .max(120)
    .optional()
    .default("Round 1"),
  roundNumber: z.coerce.number().int().min(1).max(30).optional().default(1),
  rounds: z.array(interviewRoundSchema).max(30).optional().default([]),
  status: z
    .enum(["scheduled", "in_progress", "completed", "offer", "rejected", "cancelled"])
    .optional()
    .default("scheduled"),
  mode: z.enum(["online", "onsite", "phone"]).optional().default("online"),
  locationOrLink: z.string().trim().max(300).optional().default(""),
  reminderEnabled: z.boolean().optional().default(true),
  reminderDaysBefore: z
    .array(z.number().int().min(0).max(30))
    .optional()
    .default([0, 1]),
  notes: z.string().trim().max(3000).optional().default(""),
  color: z.string().trim().max(30).optional().default("#6366f1"),
});

export const updateInterviewSchema = createInterviewSchema.partial();

export const interviewQuerySchema = z.object({
  status: z
    .enum(["all", "upcoming", "scheduled", "in_progress", "completed", "offer", "rejected", "cancelled"])
    .optional()
    .default("all"),
  sourceType: z
    .enum(["all", "portal", "referral", "recruiter", "direct", "other"])
    .optional()
    .default("all"),
  search: z.string().optional(),
});

export type CreateInterviewInput = z.infer<typeof createInterviewSchema>;
export type UpdateInterviewInput = z.infer<typeof updateInterviewSchema>;
export type InterviewQueryInput = z.infer<typeof interviewQuerySchema>;
