import { test, describe } from "node:test";
import assert from "node:assert";
import { z } from "zod";

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

const createSubscriptionSchema = z
  .object({
    kind: z.enum(["subscription", "emi"]).optional().default("subscription"),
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
    endDateKey: z.string().regex(dateKeyRegex).nullable().optional(),
    emiTotalInstallments: z.coerce.number().int().min(1).max(600).nullable().optional(),
    emiPaidInstallments: z.coerce.number().int().min(0).max(600).nullable().optional(),
    emiPrincipalAmount: z.coerce.number().min(0).max(1000000000).nullable().optional(),
    emiInterestRate: z.coerce.number().min(0).max(100).nullable().optional(),
    reminderEnabled: z.boolean().optional().default(true),
    reminderDaysBefore: z.array(z.number().int().min(0).max(90)).optional().default([1, 3]),
    autoRenew: z.boolean().optional().default(true),
    status: z
      .enum(["active", "trial", "paused", "cancelled", "completed"])
      .optional()
      .default("active"),
  })
  .refine(
    (data) =>
      data.emiTotalInstallments == null ||
      data.emiPaidInstallments == null ||
      data.emiPaidInstallments <= data.emiTotalInstallments,
    { message: "Paid installments cannot exceed total tenure" }
  );

const createCardSchema = z.object({
  nickname: z.string().trim().min(1).max(100),
  cardholderName: z.string().trim().min(1).max(120),
  bankName: z.string().trim().min(1).max(100),
  cardType: z.enum(["credit", "debit", "virtual", "prepaid"]).optional().default("credit"),
  network: z.enum(["visa", "mastercard", "amex", "rupay", "discover", "other"]).optional().default("visa"),
  cardNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s+/g, ""))
    .refine((v) => /^\d{12,19}$/.test(v), "Card number must be 12 to 19 digits"),
  expiryMonth: z.string().trim().refine((v) => /^(0[1-9]|1[0-2])$/.test(v)),
  expiryYear: z.string().trim().refine((v) => /^(\d{2}|\d{4})$/.test(v)),
  cvv: z.string().trim().refine((v) => v === "" || /^\d{3,4}$/.test(v)).optional().default(""),
  isDefault: z.boolean().optional().default(false),
});

function advanceDateKeyByCycle(dateKey, cycle) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (cycle === "weekly") date.setUTCDate(date.getUTCDate() + 7);
  else if (cycle === "monthly") date.setUTCMonth(date.getUTCMonth() + 1);
  else if (cycle === "quarterly") date.setUTCMonth(date.getUTCMonth() + 3);
  else if (cycle === "yearly") date.setUTCFullYear(date.getUTCFullYear() + 1);
  return date.toISOString().split("T")[0];
}

function maskCardNumber(num) {
  const clean = num.replace(/\s+/g, "");
  return `•••• •••• •••• ${clean.slice(-4)}`;
}

describe("Subscriptions & Renewal Reminders Suite", () => {
  test("Validates valid subscription with dates and reminder days", () => {
    const res = createSubscriptionSchema.safeParse({
      name: "GitHub Copilot",
      amount: 850,
      currency: "INR",
      billingCycle: "monthly",
      startDateKey: "2026-01-15",
      nextBillingDateKey: "2026-12-15",
      reminderEnabled: true,
      reminderDaysBefore: [1, 3, 7],
    });
    assert.strictEqual(res.success, true);
    assert.deepStrictEqual(res.data.reminderDaysBefore, [1, 3, 7]);
  });

  test("Rejects invalid billing date format and negative amount", () => {
    const res = createSubscriptionSchema.safeParse({
      name: "Netflix",
      amount: -10,
      startDateKey: "15-01-2026",
      nextBillingDateKey: "2026-12-15",
    });
    assert.strictEqual(res.success, false);
  });

  test("Advances billing cycle dates accurately for weekly, monthly, quarterly, yearly", () => {
    assert.strictEqual(advanceDateKeyByCycle("2026-11-30", "weekly"), "2026-12-07");
    assert.strictEqual(advanceDateKeyByCycle("2026-11-15", "monthly"), "2026-12-15");
    assert.strictEqual(advanceDateKeyByCycle("2026-01-15", "quarterly"), "2026-04-15");
    assert.strictEqual(advanceDateKeyByCycle("2026-11-30", "yearly"), "2027-11-30");
  });

  test("Validates EMI payload and rejects paid installments exceeding total tenure", () => {
    const validEmi = createSubscriptionSchema.safeParse({
      kind: "emi",
      name: "iPhone 16 Pro EMI",
      provider: "HDFC Bank",
      category: "Gadget / Phone",
      amount: 5500,
      currency: "INR",
      billingCycle: "monthly",
      startDateKey: "2026-06-05",
      nextBillingDateKey: "2026-12-05",
      endDateKey: "2027-05-05",
      emiTotalInstallments: 12,
      emiPaidInstallments: 6,
      emiPrincipalAmount: 66000,
      emiInterestRate: 0,
      autoRenew: false,
    });
    assert.strictEqual(validEmi.success, true);
    assert.strictEqual(validEmi.data.kind, "emi");
    assert.strictEqual(validEmi.data.emiTotalInstallments, 12);

    const invalidEmi = createSubscriptionSchema.safeParse({
      kind: "emi",
      name: "Bad EMI",
      amount: 2000,
      startDateKey: "2026-06-05",
      nextBillingDateKey: "2026-12-05",
      emiTotalInstallments: 6,
      emiPaidInstallments: 7,
    });
    assert.strictEqual(invalidEmi.success, false);
  });
});

describe("Saved Cards Vault Suite", () => {
  test("Validates and normalizes spaced card numbers and extracts last4", () => {
    const res = createCardSchema.safeParse({
      nickname: "HDFC Millennia",
      cardholderName: "ALEX MERCER",
      bankName: "HDFC Bank",
      cardType: "credit",
      network: "visa",
      cardNumber: "4532 0192 8374 4821",
      expiryMonth: "09",
      expiryYear: "29",
      cvv: "419",
      isDefault: true,
    });
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.data.cardNumber, "4532019283744821");
    assert.strictEqual(res.data.cardNumber.slice(-4), "4821");
    assert.strictEqual(maskCardNumber(res.data.cardNumber), "•••• •••• •••• 4821");
  });

  test("Rejects invalid card numbers, expiry months, and malformed CVV", () => {
    const badNum = createCardSchema.safeParse({
      nickname: "Bad Card",
      cardholderName: "TEST",
      bankName: "Bank",
      cardNumber: "1234",
      expiryMonth: "13",
      expiryYear: "29",
      cvv: "12",
    });
    assert.strictEqual(badNum.success, false);
  });
});
