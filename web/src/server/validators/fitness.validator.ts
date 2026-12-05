import { z } from "zod";

export const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

export const createFoodEntrySchema = z.object({
  dateKey: z.string().regex(dateKeyRegex, "Date must be in YYYY-MM-DD format"),
  mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]).optional().default("lunch"),
  foodName: z
    .string()
    .trim()
    .min(1, "Food name is required")
    .max(160, "Food name cannot exceed 160 characters"),
  portionSize: z.string().trim().max(100).optional().default("1 serving"),
  calories: z.coerce.number().min(0, "Calories cannot be negative").max(20000),
  proteinGrams: z.coerce.number().min(0).max(2000).optional().default(0),
  carbsGrams: z.coerce.number().min(0).max(2000).optional().default(0),
  fatGrams: z.coerce.number().min(0).max(2000).optional().default(0),
  aiDetected: z.boolean().optional().default(false),
  confidenceNote: z.string().trim().max(500).optional().default(""),
  notes: z.string().trim().max(500).optional().default(""),
});

export const createExerciseEntrySchema = z.object({
  dateKey: z.string().regex(dateKeyRegex, "Date must be in YYYY-MM-DD format"),
  activityType: z
    .enum(["running", "walking", "cycling", "gym", "yoga", "hiit", "swimming", "other"])
    .optional()
    .default("running"),
  title: z
    .string()
    .trim()
    .min(1, "Activity title is required")
    .max(160, "Activity title cannot exceed 160 characters"),
  durationMinutes: z.coerce.number().min(1, "Duration must be at least 1 minute").max(1440),
  distanceKm: z.coerce.number().min(0).max(500).nullable().optional(),
  caloriesBurned: z.coerce.number().min(0).max(15000),
  notes: z.string().trim().max(500).optional().default(""),
});

export const upsertFitnessGoalSchema = z.object({
  dailyCalorieGoal: z.coerce.number().int().min(500).max(10000),
  dailyBurnGoal: z.coerce.number().int().min(50).max(5000),
});

export const analyzeFoodImageSchema = z.object({
  imageBase64: z
    .string()
    .min(20, "Food image data is required")
    .max(7_000_000, "Image is too large (max ~5MB)"),
  mimeType: z
    .enum(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"])
    .optional()
    .default("image/jpeg"),
  mealHint: z.enum(["breakfast", "lunch", "dinner", "snack"]).optional(),
});

export type CreateFoodEntryInput = z.infer<typeof createFoodEntrySchema>;
export type CreateExerciseEntryInput = z.infer<typeof createExerciseEntrySchema>;
export type UpsertFitnessGoalInput = z.infer<typeof upsertFitnessGoalSchema>;
