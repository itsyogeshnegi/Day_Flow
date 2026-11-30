import mongoose, { Schema, Document, Model } from "mongoose";

export interface IHabitDocument extends Document {
  userId: string;
  name: string;
  description?: string;
  category: string;
  icon: string;
  color: string;
  schedule: {
    type: "daily" | "selected_days";
    daysOfWeek: number[]; // 0 for Sunday, 1 for Monday, etc.
  };
  startDateKey: string; // YYYY-MM-DD
  endDateKey?: string | null; // YYYY-MM-DD
  reminderEnabled: boolean;
  reminderTimeLocal?: string | null; // HH:mm
  archivedAt?: Date | null;
  streakCurrent: number;
  streakBest: number;
  totalCompletions: number;
  createdAt: Date;
  updatedAt: Date;
}

const HabitScheduleSchema = new Schema(
  {
    type: {
      type: String,
      enum: ["daily", "selected_days"],
      default: "daily",
    },
    daysOfWeek: {
      type: [Number],
      default: [0, 1, 2, 3, 4, 5, 6],
    },
  },
  { _id: false }
);

const HabitSchema = new Schema<IHabitDocument>(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, default: "", maxlength: 1000 },
    category: { type: String, default: "Personal", trim: true, index: true },
    icon: { type: String, default: "Flame" },
    color: { type: String, default: "#3b82f6" },
    schedule: {
      type: HabitScheduleSchema,
      default: () => ({ type: "daily", daysOfWeek: [0, 1, 2, 3, 4, 5, 6] }),
    },
    startDateKey: { type: String, required: true, index: true },
    endDateKey: { type: String, default: null },
    reminderEnabled: { type: Boolean, default: false },
    reminderTimeLocal: { type: String, default: "09:00" },
    archivedAt: { type: Date, default: null, index: true },
    streakCurrent: { type: Number, default: 0 },
    streakBest: { type: Number, default: 0 },
    totalCompletions: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

HabitSchema.index({ userId: 1, archivedAt: 1, createdAt: 1 });
HabitSchema.index({ userId: 1, category: 1 });

export const HabitModel: Model<IHabitDocument> =
  mongoose.models.Habit || mongoose.model<IHabitDocument>("Habit", HabitSchema);
