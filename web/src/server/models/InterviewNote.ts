import mongoose, { Schema, Document, Model } from "mongoose";

export interface IInterviewNoteDocument extends Document {
  userId: string;
  title: string;
  description: string;
  contentMarkdown: string;
  category: string;
  tags: string[];
  noteType: "concept" | "tutorial" | "snippet" | "other";
  isPinned: boolean;
  isBookmarked: boolean;
  isArchived: boolean;
  status: "draft" | "published";
  lastReviewedAt?: Date | null;
  nextReviewAt?: Date | null;
  reviewStatus: "not_started" | "learning" | "needs_revision" | "mastered";
  createdAt: Date;
  updatedAt: Date;
}

const InterviewNoteSchema = new Schema<IInterviewNoteDocument>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 250 },
    description: { type: String, default: "", trim: true, maxlength: 1000 },
    contentMarkdown: { type: String, default: "" },
    category: {
      type: String,
      default: "JavaScript",
      trim: true,
      index: true,
    },
    tags: { type: [String], default: [] },
    noteType: {
      type: String,
      enum: ["concept", "tutorial", "snippet", "other"],
      default: "concept",
    },
    isPinned: { type: Boolean, default: false, index: true },
    isBookmarked: { type: Boolean, default: false, index: true },
    isArchived: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "published",
    },
    lastReviewedAt: { type: Date, default: null },
    nextReviewAt: { type: Date, default: null, index: true },
    reviewStatus: {
      type: String,
      enum: ["not_started", "learning", "needs_revision", "mastered"],
      default: "not_started",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

InterviewNoteSchema.index({ userId: 1, createdAt: -1 });
InterviewNoteSchema.index({ userId: 1, category: 1 });
InterviewNoteSchema.index({ userId: 1, isPinned: -1, updatedAt: -1 });
InterviewNoteSchema.index({ userId: 1, isArchived: 1, isPinned: -1, updatedAt: -1 });
InterviewNoteSchema.index({ userId: 1, isArchived: 1 });
InterviewNoteSchema.index({ userId: 1, isBookmarked: 1 });
InterviewNoteSchema.index({ userId: 1, nextReviewAt: 1 });

export const InterviewNoteModel: Model<IInterviewNoteDocument> =
  mongoose.models.InterviewNote ||
  mongoose.model<IInterviewNoteDocument>("InterviewNote", InterviewNoteSchema);
