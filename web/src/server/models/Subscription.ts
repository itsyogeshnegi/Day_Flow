import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISubscriptionDocument extends Document {
  userId: string;
  kind: "subscription" | "emi";
  name: string;
  provider?: string;
  category: string;
  amount: number;
  currency: string;
  billingCycle: "weekly" | "monthly" | "quarterly" | "yearly" | "custom";
  startDateKey: string;
  nextBillingDateKey: string;
  endDateKey?: string | null;
  emiTotalInstallments?: number | null;
  emiPaidInstallments?: number | null;
  emiPrincipalAmount?: number | null;
  emiInterestRate?: number | null;
  reminderEnabled: boolean;
  reminderDaysBefore: number[];
  autoRenew: boolean;
  status: "active" | "trial" | "paused" | "cancelled" | "completed";
  cardId?: string | null;
  paymentMethodLabel?: string;
  websiteUrl?: string;
  notes?: string;
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionSchema = new Schema<ISubscriptionDocument>(
  {
    userId: { type: String, required: true, index: true },
    kind: {
      type: String,
      enum: ["subscription", "emi"],
      default: "subscription",
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 150 },
    provider: { type: String, trim: true, default: "" },
    category: { type: String, trim: true, default: "SaaS" },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, trim: true, default: "INR" },
    billingCycle: {
      type: String,
      enum: ["weekly", "monthly", "quarterly", "yearly", "custom"],
      default: "monthly",
    },
    startDateKey: { type: String, required: true },
    nextBillingDateKey: { type: String, required: true, index: true },
    endDateKey: { type: String, default: null },
    emiTotalInstallments: { type: Number, default: null, min: 1 },
    emiPaidInstallments: { type: Number, default: null, min: 0 },
    emiPrincipalAmount: { type: Number, default: null, min: 0 },
    emiInterestRate: { type: Number, default: null, min: 0 },
    reminderEnabled: { type: Boolean, default: true },
    reminderDaysBefore: { type: [Number], default: [1, 3] },
    autoRenew: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ["active", "trial", "paused", "cancelled", "completed"],
      default: "active",
      index: true,
    },
    cardId: { type: String, default: null },
    paymentMethodLabel: { type: String, trim: true, default: "" },
    websiteUrl: { type: String, trim: true, default: "" },
    notes: { type: String, trim: true, default: "" },
    color: { type: String, default: "#6366f1" },
  },
  {
    timestamps: true,
  }
);

SubscriptionSchema.index({ userId: 1, nextBillingDateKey: 1 });
SubscriptionSchema.index({ userId: 1, status: 1 });

export const SubscriptionModel: Model<ISubscriptionDocument> =
  mongoose.models.Subscription ||
  mongoose.model<ISubscriptionDocument>("Subscription", SubscriptionSchema);
