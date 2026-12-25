import mongoose, { Schema, Document, Model } from "mongoose";

export interface IWishDocument extends Document {
  userId: string;
  title: string;
  type: "big" | "small";
  description?: string;
  url?: string;
  startedDateKey: string;
  status: "dreaming" | "saving" | "achieved";
  priority: "low" | "medium" | "high";
  estimatedCost?: number | null;
  createdAt: Date;
  updatedAt: Date;
}

const WishSchema = new Schema<IWishDocument>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    type: {
      type: String,
      enum: ["big", "small"],
      default: "small",
      index: true,
    },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    url: { type: String, trim: true, maxlength: 600, default: "" },
    startedDateKey: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ["dreaming", "saving", "achieved"],
      default: "dreaming",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    estimatedCost: { type: Number, min: 0, default: null },
  },
  {
    timestamps: true,
  }
);

WishSchema.index({ userId: 1, type: 1, createdAt: -1 });

export const WishModel: Model<IWishDocument> =
  mongoose.models.Wish || mongoose.model<IWishDocument>("Wish", WishSchema);
