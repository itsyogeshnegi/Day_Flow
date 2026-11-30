import {
  IInterviewNote,
  IInterviewQuestion,
  IRevisionItem,
  IRevisionSummary,
  NoteCategory,
  NoteType,
  NoteStatus,
  ReviewStatus,
  QuestionDifficulty,
} from "@/types";

export type {
  IInterviewNote,
  IInterviewQuestion,
  IRevisionItem,
  IRevisionSummary,
  NoteCategory,
  NoteType,
  NoteStatus,
  ReviewStatus,
  QuestionDifficulty,
};

export const NOTE_CATEGORIES = [
  "JavaScript",
  "React.js",
  "Next.js",
  "TypeScript",
  "Node.js",
  "Express.js",
  "MongoDB",
  "HTML",
  "CSS",
  "Tailwind CSS",
  "Redux Toolkit",
  "API Development",
  "System Design",
  "Database Design",
  "Authentication",
  "DSA",
  "Other",
] as const;

export const QUESTION_DIFFICULTIES: QuestionDifficulty[] = [
  "beginner",
  "intermediate",
  "advanced",
];

export const REVIEW_STATUSES: ReviewStatus[] = [
  "not_started",
  "learning",
  "needs_revision",
  "mastered",
];
