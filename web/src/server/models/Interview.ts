import mongoose, { Schema, Document, Model } from "mongoose";
import {
  InterviewMode,
  InterviewRoundStatus,
  InterviewSourceType,
  InterviewStatus,
} from "@/types";

export interface IInterviewRoundSubdoc {
  _id?: mongoose.Types.ObjectId;
  roundNumber: number;
  roundName: string;
  dateKey?: string | null;
  time?: string;
  status: InterviewRoundStatus;
  notes?: string;
}

export interface IInterviewDocument extends Document {
  userId: string;
  companyName: string;
  position: string;
  interviewDateKey: string;
  interviewTime?: string;
  portalDateKey?: string | null;
  sourceType: InterviewSourceType;
  referenceOrPortal: string;
  jobUrl?: string;
  currentRound: string;
  roundNumber: number;
  rounds: IInterviewRoundSubdoc[];
  status: InterviewStatus;
  mode: InterviewMode;
  locationOrLink?: string;
  reminderEnabled: boolean;
  reminderDaysBefore: number[];
  notes?: string;
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

const InterviewRoundSchema = new Schema<IInterviewRoundSubdoc>(
  {
    roundNumber: { type: Number, required: true, min: 1 },
    roundName: { type: String, required: true, trim: true, maxlength: 120 },
    dateKey: { type: String, default: null },
    time: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["scheduled", "passed", "failed", "pending", "cancelled"],
      default: "scheduled",
    },
    notes: { type: String, trim: true, default: "" },
  },
  { _id: true }
);

const InterviewSchema = new Schema<IInterviewDocument>(
  {
    userId: { type: String, required: true, index: true },
    companyName: { type: String, required: true, trim: true, maxlength: 150 },
    position: { type: String, required: true, trim: true, maxlength: 150 },
    interviewDateKey: { type: String, required: true, index: true },
    interviewTime: { type: String, trim: true, default: "" },
    portalDateKey: { type: String, default: null },
    sourceType: {
      type: String,
      enum: ["portal", "referral", "recruiter", "direct", "other"],
      default: "portal",
    },
    referenceOrPortal: { type: String, trim: true, default: "" },
    jobUrl: { type: String, trim: true, default: "" },
    currentRound: { type: String, trim: true, default: "Round 1" },
    roundNumber: { type: Number, default: 1, min: 1, max: 30 },
    rounds: { type: [InterviewRoundSchema], default: [] },
    status: {
      type: String,
      enum: ["scheduled", "in_progress", "completed", "offer", "rejected", "cancelled"],
      default: "scheduled",
      index: true,
    },
    mode: {
      type: String,
      enum: ["online", "onsite", "phone"],
      default: "online",
    },
    locationOrLink: { type: String, trim: true, default: "" },
    reminderEnabled: { type: Boolean, default: true },
    reminderDaysBefore: { type: [Number], default: [0, 1] },
    notes: { type: String, trim: true, default: "" },
    color: { type: String, default: "#6366f1" },
  },
  {
    timestamps: true,
  }
);

InterviewSchema.index({ userId: 1, interviewDateKey: 1 });
InterviewSchema.index({ userId: 1, status: 1 });

export const InterviewModel: Model<IInterviewDocument> =
  mongoose.models.Interview ||
  mongoose.model<IInterviewDocument>("Interview", InterviewSchema);
