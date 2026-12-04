import { test, describe } from "node:test";
import assert from "node:assert";
import crypto from "node:crypto";
import { z } from "zod";

const monthKeyRegex = /^\d{4}-\d{2}$/;
const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

const createCashflowEntrySchema = z.object({
  monthKey: z.string().regex(monthKeyRegex).optional(),
  type: z.enum(["salary", "freelance", "extra_income", "expense", "investment", "saving"]),
  title: z.string().trim().min(1).max(150),
  sourceOrClient: z.string().trim().max(120).optional().default(""),
  category: z.string().trim().max(60).optional().default("General"),
  amount: z.coerce.number().min(0).max(100000000),
  currency: z.string().trim().min(1).max(10).optional().default("INR"),
  dateKey: z.string().regex(dateKeyRegex),
  status: z.enum(["received", "expected", "paid", "planned"]).optional().default("received"),
  isRecurring: z.boolean().optional().default(false),
});

const pinSchema = z.string().trim().regex(/^\d{4,6}$/, "Vault PIN must be 4 to 6 numeric digits");

describe("Personal Monthly Cashflow & Vault PIN Suite", () => {
  test("Validates salary, freelance, and planned SIP cashflow entries", () => {
    const freelance = createCashflowEntrySchema.safeParse({
      type: "freelance",
      title: "Landing Page Redesign",
      sourceOrClient: "Acme Studio",
      category: "Web Dev",
      amount: 18500,
      dateKey: "2026-12-08",
      status: "received",
    });
    assert.strictEqual(freelance.success, true);
    assert.strictEqual(freelance.data.amount, 18500);

    const invalid = createCashflowEntrySchema.safeParse({
      type: "salary",
      title: "Salary",
      amount: -500,
      dateKey: "2026-12-01",
    });
    assert.strictEqual(invalid.success, false);
  });

  test("Computes cashflow commitments, free cash, and savings rate accurately", () => {
    const totalIncome = 80000; // e.g. 60k salary + 20k freelance
    const fixedEmisAndSubs = 15473;
    const expenses = 22000;
    const investmentsAndSavings = 15000;

    const freeCashflow = totalIncome - fixedEmisAndSubs - expenses - investmentsAndSavings;
    const commitmentRatioPct = Math.round((fixedEmisAndSubs / totalIncome) * 100);
    const savingsRatePct = Math.round(
      ((investmentsAndSavings + Math.max(0, freeCashflow)) / totalIncome) * 100
    );

    assert.strictEqual(freeCashflow, 27527);
    assert.strictEqual(commitmentRatioPct, 19);
    assert.strictEqual(savingsRatePct, 53);
  });

  test("Enforces 4-to-6 numeric digit Vault PIN format and scrypt verification", async () => {
    assert.strictEqual(pinSchema.safeParse("2002").success, true);
    assert.strictEqual(pinSchema.safeParse("200213").success, true);
    assert.strictEqual(pinSchema.safeParse("123").success, false);
    assert.strictEqual(pinSchema.safeParse("abcd").success, false);

    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync("200213", salt, 64);
    const checkSame = crypto.scryptSync("200213", salt, 64);
    const checkWrong = crypto.scryptSync("999999", salt, 64);

    assert.strictEqual(crypto.timingSafeEqual(derived, checkSame), true);
    assert.strictEqual(crypto.timingSafeEqual(derived, checkWrong), false);
  });
});
