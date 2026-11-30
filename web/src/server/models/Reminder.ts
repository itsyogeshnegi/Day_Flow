import mongoose, { Schema, Document, Model } from "mongoose";

export interface IReminderDocument extends Document {
  userId: string;
  eventId: string;
  entityType?: "event" | "habit";
  habitId?: string | null;
  eventTitle: string;
  eventStartAt?: Date | null;
  scheduledAt: Date;
  offsetMinutes: number;
  status: "scheduled" | "delivered" | "dismissed" | "cancelled";
  deliveredAt?: Date | null;
  dismissedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ReminderSchema = new Schema<IReminderDocument>(
  {
    userId: { type: String, required: true, index: true },
    eventId: { type: String, required: true, index: true },
    entityType: { type: String, enum: ["event", "habit"], default: "event" },
    habitId: { type: String, default: null },
    eventTitle: { type: String, required: true, trim: true },
    eventStartAt: { type: Date, default: null },
    scheduledAt: { type: Date, required: true, index: true },
    offsetMinutes: { type: Number, required: true },
    status: {
      type: String,
      enum: ["scheduled", "delivered", "dismissed", "cancelled"],
      default: "scheduled",
      index: true,
    },
    deliveredAt: { type: Date, default: null },
    dismissedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate reminders for the exact same event and offset
ReminderSchema.index({ userId: 1, eventId: 1, offsetMinutes: 1 }, { unique: true });
// Optimize polling for due reminders
ReminderSchema.index({ userId: 1, status: 1, scheduledAt: 1 });

export const ReminderModel: Model<IReminderDocument> =
  mongoose.models.Reminder || mongoose.model<IReminderDocument>("Reminder", ReminderSchema);
