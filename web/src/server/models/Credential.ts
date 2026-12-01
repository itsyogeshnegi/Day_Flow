import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICredentialDocument extends Document {
  userId: string;
  platform: string;
  label?: string;
  category: "work" | "personal" | "banking" | "cloud" | "social" | "shopping" | "other";
  usernameOrId: string; // AES-256-GCM encrypted at rest
  password: string; // AES-256-GCM encrypted at rest
  websiteUrl?: string;
  notes?: string; // AES-256-GCM encrypted at rest
  color: string;
  isFavorite: boolean;
  lastRotatedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CredentialSchema = new Schema<ICredentialDocument>(
  {
    userId: { type: String, required: true, index: true },
    platform: { type: String, required: true, trim: true, maxlength: 120 },
    label: { type: String, trim: true, maxlength: 120, default: "" },
    category: {
      type: String,
      enum: ["work", "personal", "banking", "cloud", "social", "shopping", "other"],
      default: "work",
    },
    usernameOrId: { type: String, required: true, trim: true },
    password: { type: String, required: true, trim: true },
    websiteUrl: { type: String, trim: true, default: "" },
    notes: { type: String, trim: true, default: "" },
    color: { type: String, default: "#6366f1" },
    isFavorite: { type: Boolean, default: false },
    lastRotatedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

CredentialSchema.index({ userId: 1, isFavorite: -1, updatedAt: -1 });

export const CredentialModel: Model<ICredentialDocument> =
  mongoose.models.Credential ||
  mongoose.model<ICredentialDocument>("Credential", CredentialSchema);
