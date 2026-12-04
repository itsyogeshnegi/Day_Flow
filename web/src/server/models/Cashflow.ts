import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICashflowEntryDocument extends Document {
  userId: string;
  monthKey: string;
  type: "salary" | "freelance" | "extra_income" | "expense" | "investment" | "saving";
  title: string;
  sourceOrClient?: string;
  category: string;
  amount: number;
  currency: string;
  dateKey: string;
  status: "received" | "expected" | "paid" | "planned";
  isRecurring: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CashflowEntrySchema = new Schema<ICashflowEntryDocument>(
  {
    userId: { type: String, required: true, index: true },
    monthKey: { type: String, required: true, index: true }, // YYYY-MM
    type: {
      type: String,
      enum: ["salary", "freelance", "extra_income", "expense", "investment", "saving"],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    sourceOrClient: { type: String, trim: true, maxlength: 120, default: "" },
    category: { type: String, trim: true, maxlength: 60, default: "General" },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, trim: true, default: "INR" },
    dateKey: { type: String, required: true },
    status: {
      type: String,
      enum: ["received", "expected", "paid", "planned"],
      default: "received",
    },
    isRecurring: { type: Boolean, default: false },
    notes: { type: String, trim: true, maxlength: 1000, default: "" },
  },
  { timestamps: true }
);

CashflowEntrySchema.index({ userId: 1, monthKey: 1, dateKey: 1 });

export const CashflowEntryModel: Model<ICashflowEntryDocument> =
  mongoose.models.CashflowEntry ||
  mongoose.model<ICashflowEntryDocument>("CashflowEntry", CashflowEntrySchema);

export interface ICashflowPlanDocument extends Document {
  userId: string;
  monthKey: string;
  monthlySalaryTarget: number;
  savingsTarget: number;
  currency: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CashflowPlanSchema = new Schema<ICashflowPlanDocument>(
  {
    userId: { type: String, required: true, index: true },
    monthKey: { type: String, required: true },
    monthlySalaryTarget: { type: Number, default: 0, min: 0 },
    savingsTarget: { type: Number, default: 0, min: 0 },
    currency: { type: String, trim: true, default: "INR" },
    notes: { type: String, trim: true, maxlength: 1000, default: "" },
  },
  { timestamps: true }
);

CashflowPlanSchema.index({ userId: 1, monthKey: 1 }, { unique: true });

export const CashflowPlanModel: Model<ICashflowPlanDocument> =
  mongoose.models.CashflowPlan ||
  mongoose.model<ICashflowPlanDocument>("CashflowPlan", CashflowPlanSchema);
