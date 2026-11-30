import mongoose, { Schema, Document, Model } from "mongoose";

export interface IInterviewQuestionDocument extends Document {
  userId: string;
  title: string;
  question: string;
  answerMarkdown: string;
  technology: string;
  topic: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  tags: string[];
  codeExample?: string | null;
  isBookmarked: boolean;
  isArchived: boolean;
  reviewStatus: "not_started" | "learning" | "needs_revision" | "mastered";
  lastReviewedAt?: Date | null;
  nextReviewAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const InterviewQuestionSchema = new Schema<IInterviewQuestionDocument>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 250 },
    question: { type: String, required: true, trim: true },
    answerMarkdown: { type: String, default: "" },
    technology: {
      type: String,
      required: true,
      trim: true,
      default: "JavaScript",
      index: true,
    },
    topic: { type: String, default: "General", trim: true },
    difficulty: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "intermediate",
      index: true,
    },
    tags: { type: [String], default: [] },
    codeExample: { type: String, default: null },
    isBookmarked: { type: Boolean, default: false, index: true },
    isArchived: { type: Boolean, default: false, index: true },
    reviewStatus: {
      type: String,
      enum: ["not_started", "learning", "needs_revision", "mastered"],
      default: "not_started",
      index: true,
    },
    lastReviewedAt: { type: Date, default: null },
    nextReviewAt: { type: Date, default: null, index: true },
  },
  {
    timestamps: true,
  }
);

InterviewQuestionSchema.index({ userId: 1, technology: 1 });
InterviewQuestionSchema.index({ userId: 1, difficulty: 1 });
InterviewQuestionSchema.index({ userId: 1, reviewStatus: 1 });
InterviewQuestionSchema.index({ userId: 1, isBookmarked: 1 });
InterviewQuestionSchema.index({ userId: 1, isArchived: 1 });
InterviewQuestionSchema.index({ userId: 1, createdAt: -1 });

export const InterviewQuestionModel: Model<IInterviewQuestionDocument> =
  mongoose.models.InterviewQuestion ||
  mongoose.model<IInterviewQuestionDocument>("InterviewQuestion", InterviewQuestionSchema);
