import mongoose, { Schema, Document, Model } from "mongoose";

export interface IFoodEntryDocument extends Document {
  userId: string;
  dateKey: string;
  mealType: "breakfast" | "lunch" | "dinner" | "snack";
  foodName: string;
  portionSize: string;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  aiDetected: boolean;
  confidenceNote?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const FoodEntrySchema = new Schema<IFoodEntryDocument>(
  {
    userId: { type: String, required: true, index: true },
    dateKey: { type: String, required: true, index: true },
    mealType: {
      type: String,
      enum: ["breakfast", "lunch", "dinner", "snack"],
      default: "lunch",
    },
    foodName: { type: String, required: true, trim: true, maxlength: 160 },
    portionSize: { type: String, trim: true, maxlength: 100, default: "1 serving" },
    calories: { type: Number, required: true, min: 0 },
    proteinGrams: { type: Number, default: 0, min: 0 },
    carbsGrams: { type: Number, default: 0, min: 0 },
    fatGrams: { type: Number, default: 0, min: 0 },
    aiDetected: { type: Boolean, default: false },
    confidenceNote: { type: String, trim: true, maxlength: 500, default: "" },
    notes: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { timestamps: true }
);

FoodEntrySchema.index({ userId: 1, dateKey: 1, createdAt: -1 });

export const FoodEntryModel: Model<IFoodEntryDocument> =
  mongoose.models.FoodEntry ||
  mongoose.model<IFoodEntryDocument>("FoodEntry", FoodEntrySchema);

export interface IExerciseEntryDocument extends Document {
  userId: string;
  dateKey: string;
  activityType:
    | "running"
    | "walking"
    | "cycling"
    | "gym"
    | "yoga"
    | "hiit"
    | "swimming"
    | "other";
  title: string;
  durationMinutes: number;
  distanceKm?: number | null;
  caloriesBurned: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ExerciseEntrySchema = new Schema<IExerciseEntryDocument>(
  {
    userId: { type: String, required: true, index: true },
    dateKey: { type: String, required: true, index: true },
    activityType: {
      type: String,
      enum: ["running", "walking", "cycling", "gym", "yoga", "hiit", "swimming", "other"],
      default: "running",
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    durationMinutes: { type: Number, required: true, min: 1 },
    distanceKm: { type: Number, default: null, min: 0 },
    caloriesBurned: { type: Number, required: true, min: 0 },
    notes: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { timestamps: true }
);

ExerciseEntrySchema.index({ userId: 1, dateKey: 1, createdAt: -1 });

export const ExerciseEntryModel: Model<IExerciseEntryDocument> =
  mongoose.models.ExerciseEntry ||
  mongoose.model<IExerciseEntryDocument>("ExerciseEntry", ExerciseEntrySchema);

export interface IFitnessGoalDocument extends Document {
  userId: string;
  dailyCalorieGoal: number;
  dailyBurnGoal: number;
  createdAt: Date;
  updatedAt: Date;
}

const FitnessGoalSchema = new Schema<IFitnessGoalDocument>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    dailyCalorieGoal: { type: Number, default: 2000, min: 500, max: 10000 },
    dailyBurnGoal: { type: Number, default: 400, min: 50, max: 5000 },
  },
  { timestamps: true }
);

export const FitnessGoalModel: Model<IFitnessGoalDocument> =
  mongoose.models.FitnessGoal ||
  mongoose.model<IFitnessGoalDocument>("FitnessGoal", FitnessGoalSchema);
