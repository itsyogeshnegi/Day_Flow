import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISubtaskItem {
  _id: mongoose.Types.ObjectId | string;
  title: string;
  isCompleted: boolean;
  completedAt?: Date | null;
}

export interface ITaskDocument extends Document {
  userId: string;
  title: string;
  description?: string;
  status: "todo" | "in_progress" | "completed" | "cancelled" | "pending";
  priority: "low" | "medium" | "high" | "urgent";
  category: string;
  tags: string[];
  dueDateKey?: string | null; // User's local YYYY-MM-DD date key
  dueAt?: Date | null;
  scheduledStartAt?: Date | null;
  scheduledEndAt?: Date | null;
  completedAt?: Date | null;
  subtasks: ISubtaskItem[];
  createdAt: Date;
  updatedAt: Date;
}

const SubtaskSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    isCompleted: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { _id: true }
);

const TaskSchema = new Schema<ITaskDocument>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 250 },
    description: { type: String, trim: true, default: "", maxlength: 2000 },
    status: {
      type: String,
      enum: ["todo", "in_progress", "completed", "cancelled", "pending"],
      default: "todo",
      index: true,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
      index: true,
    },
    category: {
      type: String,
      default: "work",
      index: true,
    },
    tags: { type: [String], default: [] },
    dueDateKey: { type: String, default: null, index: true },
    dueAt: { type: Date, default: null, index: true },
    scheduledStartAt: { type: Date, default: null },
    scheduledEndAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    subtasks: { type: [SubtaskSchema], default: [] },
  },
  {
    timestamps: true,
  }
);

// Validate scheduled time range if both are present
TaskSchema.pre("save", function (next) {
  if (this.scheduledStartAt && this.scheduledEndAt) {
    if (new Date(this.scheduledEndAt).getTime() < new Date(this.scheduledStartAt).getTime()) {
      return next(new Error("Scheduled end time cannot be earlier than scheduled start time"));
    }
  }
  next();
});

// Indexes for query optimization
TaskSchema.index({ userId: 1, createdAt: -1 });
TaskSchema.index({ userId: 1, status: 1 });
TaskSchema.index({ userId: 1, priority: 1 });
TaskSchema.index({ userId: 1, dueDateKey: 1 });
TaskSchema.index({ userId: 1, category: 1 });
TaskSchema.index({ userId: 1, status: 1, dueAt: 1 });
TaskSchema.index({ userId: 1, status: 1, dueDateKey: 1 });
TaskSchema.index({ userId: 1, status: 1, completedAt: -1 });

export const TaskModel: Model<ITaskDocument> =
  mongoose.models.Task || mongoose.model<ITaskDocument>("Task", TaskSchema);
