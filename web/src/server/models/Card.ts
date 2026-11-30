import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICardDocument extends Document {
  userId: string;
  nickname: string;
  cardholderName: string;
  bankName: string;
  cardType: "credit" | "debit" | "virtual" | "prepaid";
  network: "visa" | "mastercard" | "amex" | "rupay" | "discover" | "other";
  cardNumber: string;
  last4: string;
  expiryMonth: string;
  expiryYear: string;
  cvv?: string;
  billingCycleDay?: number | null;
  creditLimit?: number | null;
  color: string;
  isDefault: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CardSchema = new Schema<ICardDocument>(
  {
    userId: { type: String, required: true, index: true },
    nickname: { type: String, required: true, trim: true, maxlength: 100 },
    cardholderName: { type: String, required: true, trim: true, maxlength: 120 },
    bankName: { type: String, required: true, trim: true, maxlength: 100 },
    cardType: {
      type: String,
      enum: ["credit", "debit", "virtual", "prepaid"],
      default: "credit",
    },
    network: {
      type: String,
      enum: ["visa", "mastercard", "amex", "rupay", "discover", "other"],
      default: "visa",
    },
    cardNumber: { type: String, required: true, trim: true },
    last4: { type: String, required: true, trim: true, maxlength: 4 },
    expiryMonth: { type: String, required: true, trim: true, maxlength: 2 },
    expiryYear: { type: String, required: true, trim: true, maxlength: 4 },
    cvv: { type: String, trim: true, default: "" },
    billingCycleDay: { type: Number, min: 1, max: 31, default: null },
    creditLimit: { type: Number, min: 0, default: null },
    color: { type: String, default: "#4F46E5" },
    isDefault: { type: Boolean, default: false },
    notes: { type: String, trim: true, default: "" },
  },
  {
    timestamps: true,
  }
);

CardSchema.index({ userId: 1, isDefault: -1, createdAt: -1 });

export const CardModel: Model<ICardDocument> =
  mongoose.models.Card || mongoose.model<ICardDocument>("Card", CardSchema);
