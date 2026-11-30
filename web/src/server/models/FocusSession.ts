import mongoose, { Schema, Document, Model } from "mongoose";

export interface IFocusSessionDocument extends Document {
  userId: string;
  taskId?: mongoose.Types.ObjectId | null;
  mode: "focus" | "short_break" | "long_break";
  status: "running" | "paused" | "completed" | "interrupted" | "skipped" | "abandoned";
  plannedDurationSeconds: number;
  remainingSeconds: number;
  actualDurationSeconds: number;
  accumulatedDurationSeconds: number;
  startedAt: Date;
  currentRunStartedAt?: Date | null;
  endsAt?: Date | null;
  pausedAt?: Date | null;
  completedAt?: Date | null;
  endedAt?: Date | null;
  completionType?: "natural" | "early" | null;
  cycleNumber: number;
  sequenceInCycle: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const FocusSessionSchema = new Schema<IFocusSessionDocument>(
  {
    userId: { type: String, required: true, index: true },
    taskId: { type: Schema.Types.ObjectId, ref: "Task", default: null },
    mode: {
      type: String,
      enum: ["focus", "short_break", "long_break"],
      default: "focus",
      required: true,
    },
    status: {
      type: String,
      enum: ["running", "paused", "completed", "interrupted", "skipped", "abandoned"],
      default: "running",
      index: true,
      required: true,
    },
    plannedDurationSeconds: { type: Number, required: true, min: 0 },
    remainingSeconds: { type: Number, required: true, min: 0 },
    actualDurationSeconds: { type: Number, default: 0, min: 0 },
    accumulatedDurationSeconds: { type: Number, default: 0, min: 0 },
    startedAt: { type: Date, default: Date.now },
    currentRunStartedAt: { type: Date, default: Date.now },
    endsAt: { type: Date, default: null },
    pausedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
    completionType: { type: String, enum: ["natural", "early", null], default: null },
    cycleNumber: { type: Number, default: 1, min: 1 },
    sequenceInCycle: { type: Number, default: 1, min: 1 },
    notes: { type: String, default: "" },
  },
  {
    timestamps: true,
  }
);

FocusSessionSchema.index({ userId: 1, startedAt: -1 });
FocusSessionSchema.index({ userId: 1, status: 1 });
FocusSessionSchema.index({ userId: 1, status: 1, startedAt: -1 });
FocusSessionSchema.index({ userId: 1, taskId: 1 });

export const FocusSessionModel: Model<IFocusSessionDocument> =
  mongoose.models.FocusSession ||
  mongoose.model<IFocusSessionDocument>("FocusSession", FocusSessionSchema);
