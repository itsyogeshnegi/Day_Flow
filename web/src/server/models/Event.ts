import mongoose, { Schema, Document, Model } from "mongoose";

export interface IEventDocument extends Document {
  userId: string;
  title: string;
  description?: string;
  startAt: Date | null;
  endAt: Date | null;
  allDay: boolean;
  startDateKey?: string | null;
  endDateKey?: string | null;
  location?: string;
  category: string;
  color?: string;
  reminderOffsetsMinutes: number[];
  createdAt: Date;
  updatedAt: Date;
}

const EventSchema = new Schema<IEventDocument>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 250 },
    description: { type: String, trim: true, default: "", maxlength: 2000 },
    startAt: { type: Date, default: null, index: true },
    endAt: { type: Date, default: null },
    allDay: { type: Boolean, default: false },
    startDateKey: { type: String, default: null, index: true },
    endDateKey: { type: String, default: null },
    location: { type: String, trim: true, default: "", maxlength: 250 },
    category: { type: String, default: "work", index: true },
    color: { type: String, default: "#3b82f6" },
    reminderOffsetsMinutes: { type: [Number], default: [15] },
  },
  {
    timestamps: true,
  }
);

// Validation pre-save hook
EventSchema.pre("save", function (next) {
  if (!this.allDay) {
    if (this.startAt && this.endAt) {
      if (new Date(this.endAt).getTime() < new Date(this.startAt).getTime()) {
        return next(new Error("Event end time cannot be earlier than start time"));
      }
    }
  } else {
    if (this.startDateKey && this.endDateKey) {
      if (this.endDateKey < this.startDateKey) {
        return next(new Error("Event end date cannot be earlier than start date"));
      }
    }
  }
  next();
});

EventSchema.index({ userId: 1, startAt: 1, endAt: 1 });
EventSchema.index({ userId: 1, startDateKey: 1, endDateKey: 1 });
EventSchema.index({ userId: 1, category: 1 });

export const EventModel: Model<IEventDocument> =
  mongoose.models.Event || mongoose.model<IEventDocument>("Event", EventSchema);
