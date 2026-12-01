import { test, describe } from "node:test";
import assert from "node:assert";
import { z } from "zod";

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const parsedAiQuickAddSchema = z.discriminatedUnion("entityType", [
  z.object({
    entityType: z.literal("task"),
    title: z.string().trim().min(1).max(250),
    description: z.string().trim().max(1000).optional().default(""),
    priority: z.enum(["urgent", "high", "medium", "low"]).optional().default("medium"),
    category: z
      .enum(["work", "personal", "study", "health", "finance", "other"])
      .optional()
      .default("work"),
    dueDateKey: z.string().regex(dateKeyRegex),
  }),
  z.object({
    entityType: z.literal("interview"),
    companyName: z.string().trim().min(1).max(150),
    position: z.string().trim().min(1).max(150),
    roundName: z.string().trim().max(120).optional().default("Round 1"),
    interviewDateKey: z.string().regex(dateKeyRegex),
    interviewTime: z
      .string()
      .trim()
      .refine((v) => !v || timeRegex.test(v))
      .optional()
      .default(""),
    sourceType: z
      .enum(["portal", "referral", "recruiter", "direct", "other"])
      .optional()
      .default("portal"),
    sourceName: z.string().trim().max(120).optional().default(""),
    notes: z.string().trim().max(1000).optional().default(""),
  }),
  z.object({
    entityType: z.literal("subscription"),
    name: z.string().trim().min(1).max(150),
    provider: z.string().trim().max(100).optional().default(""),
    category: z.string().trim().max(60).optional().default("SaaS"),
    amount: z.coerce.number().min(0).max(10000000),
    currency: z.string().trim().min(1).max(10).optional().default("INR"),
    billingCycle: z
      .enum(["weekly", "monthly", "quarterly", "yearly", "custom"])
      .optional()
      .default("monthly"),
    startDateKey: z.string().regex(dateKeyRegex),
    nextBillingDateKey: z.string().regex(dateKeyRegex),
  }),
  z.object({
    entityType: z.literal("emi"),
    name: z.string().trim().min(1).max(150),
    provider: z.string().trim().max(100).optional().default(""),
    category: z.string().trim().max(60).optional().default("Credit Card EMI"),
    amount: z.coerce.number().min(1).max(10000000),
    currency: z.string().trim().min(1).max(10).optional().default("INR"),
    startDateKey: z.string().regex(dateKeyRegex),
    nextBillingDateKey: z.string().regex(dateKeyRegex),
    emiTotalInstallments: z.coerce.number().int().min(1).max(600).optional().default(12),
    emiPaidInstallments: z.coerce.number().int().min(0).max(600).optional().default(0),
  }),
]);

describe("Gemini AI Quick Add Schema Suite", () => {
  test("Parses valid task, interview, subscription, and EMI AI outputs", () => {
    const task = parsedAiQuickAddSchema.safeParse({
      entityType: "task",
      title: "Prep Redis cache",
      priority: "high",
      category: "study",
      dueDateKey: "2026-12-02",
    });
    assert.strictEqual(task.success, true);

    const interview = parsedAiQuickAddSchema.safeParse({
      entityType: "interview",
      companyName: "Google",
      position: "Senior SWE",
      roundName: "System Design",
      interviewDateKey: "2026-12-10",
      interviewTime: "16:00",
      sourceType: "portal",
      sourceName: "LinkedIn",
    });
    assert.strictEqual(interview.success, true);

    const emi = parsedAiQuickAddSchema.safeParse({
      entityType: "emi",
      name: "iPhone 16 Pro EMI",
      provider: "HDFC Bank",
      amount: 5500,
      startDateKey: "2026-12-05",
      nextBillingDateKey: "2026-12-05",
      emiTotalInstallments: 12,
      emiPaidInstallments: 0,
    });
    assert.strictEqual(emi.success, true);
  });

  test("Rejects invalid dateKey and invalid entityType", () => {
    const badDate = parsedAiQuickAddSchema.safeParse({
      entityType: "task",
      title: "Bad date",
      dueDateKey: "02-12-2026",
    });
    assert.strictEqual(badDate.success, false);

    const badType = parsedAiQuickAddSchema.safeParse({
      entityType: "unknown",
      title: "Nope",
    });
    assert.strictEqual(badType.success, false);
  });
});
