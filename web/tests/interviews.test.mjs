import { test, describe } from "node:test";
import assert from "node:assert";
import { z } from "zod";

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const createInterviewSchema = z.object({
  companyName: z.string().trim().min(1).max(150),
  position: z.string().trim().min(1).max(150),
  interviewDateKey: z.string().regex(dateKeyRegex),
  interviewTime: z
    .string()
    .trim()
    .refine((val) => !val || timeRegex.test(val))
    .optional()
    .default(""),
  portalDateKey: z.string().regex(dateKeyRegex).nullable().optional(),
  sourceType: z
    .enum(["portal", "referral", "recruiter", "direct", "other"])
    .optional()
    .default("portal"),
  referenceOrPortal: z.string().trim().max(150).optional().default(""),
  currentRound: z.string().trim().min(1).max(120).optional().default("Round 1"),
  roundNumber: z.coerce.number().int().min(1).max(30).optional().default(1),
  status: z
    .enum(["scheduled", "in_progress", "completed", "offer", "rejected", "cancelled"])
    .optional()
    .default("scheduled"),
  mode: z.enum(["online", "onsite", "phone"]).optional().default("online"),
});

describe("Interview Tracker Suite", () => {
  test("validates interview with company, position, date, round, portal/reference and portal applied date", () => {
    const res = createInterviewSchema.safeParse({
      companyName: "Razorpay",
      position: "Senior Frontend Engineer",
      interviewDateKey: "2026-12-10",
      interviewTime: "15:30",
      portalDateKey: "2026-12-01",
      sourceType: "portal",
      referenceOrPortal: "LinkedIn",
      currentRound: "Technical Round 1",
      roundNumber: 1,
      status: "scheduled",
      mode: "online",
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.data.companyName, "Razorpay");
    assert.strictEqual(res.data.portalDateKey, "2026-12-01");
    assert.strictEqual(res.data.referenceOrPortal, "LinkedIn");
  });

  test("validates referral source with reference person name", () => {
    const res = createInterviewSchema.safeParse({
      companyName: "Stripe",
      position: "Full Stack Engineer",
      interviewDateKey: "2026-12-14",
      sourceType: "referral",
      referenceOrPortal: "Amit Sharma",
      currentRound: "System Design",
      roundNumber: 2,
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.data.sourceType, "referral");
    assert.strictEqual(res.data.referenceOrPortal, "Amit Sharma");
    assert.strictEqual(res.data.roundNumber, 2);
  });

  test("rejects missing companyName, position, or invalid interviewDateKey", () => {
    const missingCompany = createInterviewSchema.safeParse({
      companyName: "",
      position: "Backend Engineer",
      interviewDateKey: "2026-12-10",
    });
    assert.strictEqual(missingCompany.success, false);

    const badDate = createInterviewSchema.safeParse({
      companyName: "Vercel",
      position: "Platform Engineer",
      interviewDateKey: "10-12-2026",
    });
    assert.strictEqual(badDate.success, false);

    const badTime = createInterviewSchema.safeParse({
      companyName: "Vercel",
      position: "Platform Engineer",
      interviewDateKey: "2026-12-10",
      interviewTime: "25:99",
    });
    assert.strictEqual(badTime.success, false);
  });
});
