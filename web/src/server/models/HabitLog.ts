import mongoose, { Schema, Document, Model } from "mongoose";

export interface IHabitLogDocument extends Document {
  userId: string;
  habitId: mongoose.Types.ObjectId | string;
  dateKey: string; // YYYY-MM-DD
  status: "completed" | "skipped" | "missed";
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const HabitLogSchema = new Schema<IHabitLogDocument>(
  {
    userId: { type: String, required: true, index: true },
    habitId: { type: Schema.Types.ObjectId, ref: "Habit", required: true, index: true },
    dateKey: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ["completed", "skipped", "missed"],
      default: "completed",
    },
    completedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

// Mandatory unique compound index preventing duplicate check-ins for the same habit and date
HabitLogSchema.index({ userId: 1, habitId: 1, dateKey: 1 }, { unique: true });
HabitLogSchema.index({ userId: 1, dateKey: 1 });

export const HabitLogModel: Model<IHabitLogDocument> =
  mongoose.models.HabitLog || mongoose.model<IHabitLogDocument>("HabitLog", HabitLogSchema);
