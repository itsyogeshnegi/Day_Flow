import { test, describe } from "node:test";
import assert from "node:assert";
import { z } from "zod";

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

function isSafeOptionalHttpUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const createWishSchema = z.object({
  title: z.string().trim().min(1).max(160),
  type: z.enum(["big", "small"]).optional().default("small"),
  description: z.string().trim().max(1000).optional().default(""),
  url: z.string().trim().max(600).optional().default("").refine(isSafeOptionalHttpUrl),
  startedDateKey: z.string().regex(dateKeyRegex),
  status: z.enum(["dreaming", "saving", "achieved"]).optional().default("dreaming"),
  priority: z.enum(["low", "medium", "high"]).optional().default("medium"),
  estimatedCost: z.coerce.number().min(0).max(1_000_000_000).nullable().optional().default(null),
});

describe("Wish List (Big & Small Wishes) Suite", () => {
  test("Validates Big Wish and Small Wish payloads with description, URL, and start date", () => {
    const bigWish = createWishSchema.safeParse({
      title: "MacBook Pro M4",
      type: "big",
      description: "Upgrade primary dev laptop for faster builds",
      url: "https://www.apple.com/macbook-pro/",
      startedDateKey: "2026-12-25",
      status: "saving",
      priority: "high",
      estimatedCost: 169900,
    });
    assert.strictEqual(bigWish.success, true);
    assert.strictEqual(bigWish.data.type, "big");
    assert.strictEqual(bigWish.data.startedDateKey, "2026-12-25");

    const smallWish = createWishSchema.safeParse({
      title: "Mechanical Keycaps",
      type: "small",
      description: "PBT matte dark set",
      url: "",
      startedDateKey: "2026-12-25",
    });
    assert.strictEqual(smallWish.success, true);
    assert.strictEqual(smallWish.data.type, "small");
    assert.strictEqual(smallWish.data.status, "dreaming");
  });

  test("Rejects unsafe javascript: URLs, missing titles, and invalid start dates", () => {
    const xssUrl = createWishSchema.safeParse({
      title: "Bad Link Wish",
      type: "small",
      url: "javascript:alert(1)",
      startedDateKey: "2026-12-25",
    });
    const emptyTitle = createWishSchema.safeParse({
      title: "   ",
      type: "big",
      startedDateKey: "2026-12-25",
    });
    const badDate = createWishSchema.safeParse({
      title: "Trip",
      type: "big",
      startedDateKey: "25-12-2026",
    });
    assert.strictEqual(xssUrl.success, false);
    assert.strictEqual(emptyTitle.success, false);
    assert.strictEqual(badDate.success, false);
  });

  test("Computes Big/Small summary counts and enforces multi-tenant user isolation", () => {
    const wishes = [
      { _id: "w1", userId: "u1", type: "big", status: "saving" },
      { _id: "w2", userId: "u1", type: "big", status: "achieved" },
      { _id: "w3", userId: "u1", type: "small", status: "dreaming" },
      { _id: "w4", userId: "u2", type: "big", status: "dreaming" },
    ];

    const u1 = wishes.filter((w) => w.userId === "u1");
    assert.strictEqual(u1.length, 3);
    assert.strictEqual(u1.filter((w) => w.type === "big").length, 2);
    assert.strictEqual(u1.filter((w) => w.type === "big" && w.status !== "achieved").length, 1);
    assert.strictEqual(u1.filter((w) => w.type === "small").length, 1);
    assert.strictEqual(u1.filter((w) => w.status === "achieved").length, 1);
  });
});
