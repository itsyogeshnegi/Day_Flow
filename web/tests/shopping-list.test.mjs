import { test, describe } from "node:test";
import assert from "node:assert";
import { z } from "zod";

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

const shoppingItemInputSchema = z.object({
  _id: z.string().optional(),
  name: z.string().trim().min(1).max(160),
  quantity: z.string().trim().max(60).optional().default(""),
  estimatedPrice: z.coerce.number().min(0).max(10_000_000).nullable().optional().default(null),
  checked: z.boolean().optional().default(false),
});

const createShoppingListSchema = z.object({
  title: z.string().trim().min(1).max(140),
  dateKey: z.string().regex(dateKeyRegex),
  category: z
    .enum(["groceries", "medicines", "household", "electronics", "personal", "other"])
    .optional()
    .default("groceries"),
  items: z.array(shoppingItemInputSchema).max(150).optional().default([]),
  notes: z.string().trim().max(1000).optional().default(""),
});

describe("Shopping & Groceries List Suite", () => {
  test("Validates shopping list with date name, category, and items", () => {
    const parsed = createShoppingListSchema.safeParse({
      title: "Sunday Groceries",
      dateKey: "2026-12-06",
      category: "groceries",
      items: [
        { name: "Organic Milk", quantity: "2 L", estimatedPrice: 140, checked: false },
        { name: "Tomatoes", quantity: "1 kg", estimatedPrice: 60, checked: true },
      ],
    });
    assert.strictEqual(parsed.success, true);
    assert.strictEqual(parsed.data.items.length, 2);
    assert.strictEqual(parsed.data.dateKey, "2026-12-06");

    const medicinesList = createShoppingListSchema.safeParse({
      title: "Pharmacy Refill",
      dateKey: "2026-12-20",
      category: "medicines",
      items: [{ name: "Vitamin D3", quantity: "1 strip", estimatedPrice: 220 }],
    });
    assert.strictEqual(medicinesList.success, true);
    assert.strictEqual(medicinesList.data.category, "medicines");
  });

  test("Rejects missing list name or malformed dateKey", () => {
    const noTitle = createShoppingListSchema.safeParse({
      title: "   ",
      dateKey: "2026-12-06",
    });
    const badDate = createShoppingListSchema.safeParse({
      title: "Weekly Market",
      dateKey: "06-12-2026",
    });
    assert.strictEqual(noTitle.success, false);
    assert.strictEqual(badDate.success, false);
  });

  test("Computes completion progress, summary totals, and user isolation", () => {
    const lists = [
      {
        _id: "l1",
        userId: "user_a",
        title: "Groceries",
        dateKey: "2026-12-06",
        items: [
          { _id: "i1", name: "Eggs", estimatedPrice: 120, checked: true },
          { _id: "i2", name: "Bread", estimatedPrice: 55, checked: false },
        ],
      },
      {
        _id: "l2",
        userId: "user_a",
        title: "Household",
        dateKey: "2026-12-05",
        items: [{ _id: "i3", name: "Detergent", estimatedPrice: 280, checked: true }],
      },
      {
        _id: "l3",
        userId: "user_b",
        title: "Other User List",
        dateKey: "2026-12-06",
        items: [{ _id: "i4", name: "Private Item", estimatedPrice: 999, checked: false }],
      },
    ];

    const userALists = lists.filter((l) => l.userId === "user_a");
    const completedLists = userALists.filter(
      (l) => l.items.length > 0 && l.items.every((i) => i.checked)
    );
    const totalItems = userALists.reduce((acc, l) => acc + l.items.length, 0);
    const checkedItems = userALists.reduce(
      (acc, l) => acc + l.items.filter((i) => i.checked).length,
      0
    );
    const estimatedTotal = userALists.reduce(
      (acc, l) => acc + l.items.reduce((s, i) => s + (i.estimatedPrice || 0), 0),
      0
    );

    assert.strictEqual(userALists.length, 2);
    assert.strictEqual(completedLists.length, 1);
    assert.strictEqual(totalItems, 3);
    assert.strictEqual(checkedItems, 2);
    assert.strictEqual(estimatedTotal, 455);
  });
});
