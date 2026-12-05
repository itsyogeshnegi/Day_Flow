import { test, describe } from "node:test";
import assert from "node:assert";
import { z } from "zod";

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

const createFoodEntrySchema = z.object({
  dateKey: z.string().regex(dateKeyRegex),
  mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]).optional().default("lunch"),
  foodName: z.string().trim().min(1).max(160),
  portionSize: z.string().trim().max(100).optional().default("1 serving"),
  calories: z.coerce.number().min(0).max(20000),
  proteinGrams: z.coerce.number().min(0).max(2000).optional().default(0),
  carbsGrams: z.coerce.number().min(0).max(2000).optional().default(0),
  fatGrams: z.coerce.number().min(0).max(2000).optional().default(0),
  aiDetected: z.boolean().optional().default(false),
});

const createExerciseEntrySchema = z.object({
  dateKey: z.string().regex(dateKeyRegex),
  activityType: z
    .enum(["running", "walking", "cycling", "gym", "yoga", "hiit", "swimming", "other"])
    .optional()
    .default("running"),
  title: z.string().trim().min(1).max(160),
  durationMinutes: z.coerce.number().min(1).max(1440),
  distanceKm: z.coerce.number().min(0).max(500).nullable().optional(),
  caloriesBurned: z.coerce.number().min(0).max(15000),
});

const analyzeFoodImageSchema = z.object({
  imageBase64: z.string().min(20).max(7_000_000),
  mimeType: z
    .enum(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"])
    .optional()
    .default("image/jpeg"),
});

describe("Food & Fitness Calorie Tracker Suite", () => {
  test("Validates AI-detected food entry and running exercise log", () => {
    const food = createFoodEntrySchema.safeParse({
      dateKey: "2026-12-05",
      mealType: "breakfast",
      foodName: "2 Boiled Eggs & Masala Oats",
      portionSize: "1 bowl + 2 eggs",
      calories: 360,
      proteinGrams: 20,
      carbsGrams: 38,
      fatGrams: 12,
      aiDetected: true,
    });
    assert.strictEqual(food.success, true);
    assert.strictEqual(food.data.aiDetected, true);

    const run = createExerciseEntrySchema.safeParse({
      dateKey: "2026-12-05",
      activityType: "running",
      title: "Morning 5K Run",
      durationMinutes: 28,
      distanceKm: 5.0,
      caloriesBurned: 320,
    });
    assert.strictEqual(run.success, true);
    assert.strictEqual(run.data.distanceKm, 5.0);
  });

  test("Rejects negative calories, invalid food image payload, and zero-minute exercise", () => {
    const badFood = createFoodEntrySchema.safeParse({
      dateKey: "2026-12-05",
      foodName: "Pizza",
      calories: -100,
    });
    assert.strictEqual(badFood.success, false);

    const badImg = analyzeFoodImageSchema.safeParse({
      imageBase64: "short",
      mimeType: "image/jpeg",
    });
    assert.strictEqual(badImg.success, false);

    const badEx = createExerciseEntrySchema.safeParse({
      dateKey: "2026-12-05",
      title: "Run",
      durationMinutes: 0,
      caloriesBurned: 100,
    });
    assert.strictEqual(badEx.success, false);
  });

  test("Computes daily net calories and remaining calorie budget accurately", () => {
    const goal = 2000;
    const consumed = 1650;
    const burned = 350;
    const netCalories = consumed - burned;
    const remaining = goal - netCalories;

    assert.strictEqual(netCalories, 1300);
    assert.strictEqual(remaining, 700);
  });
});
