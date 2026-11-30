import { NoteRepository } from "../repositories/note.repository";
import { InterviewQuestionRepository } from "../repositories/interview-question.repository";
import { IRevisionItem, IRevisionSummary, ReviewStatus } from "@/types";

export class RevisionService {
  static async getRevisionItems(
    userId: string,
    filter?: {
      reviewStatus?: ReviewStatus;
      dueOnly?: boolean;
      limit?: number;
      page?: number;
    }
  ): Promise<{ items: IRevisionItem[]; total: number; page: number; limit: number }> {
    const page = filter?.page || 1;
    const limit = filter?.limit || 20;
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];

    const [notesRes, questionsRes] = await Promise.all([
      NoteRepository.findNotes(userId, {
        limit: 100,
        page: 1,
        isArchived: false,
        reviewStatus: filter?.reviewStatus,
      }),
      InterviewQuestionRepository.findQuestions(userId, {
        limit: 100,
        page: 1,
        isArchived: false,
        reviewStatus: filter?.reviewStatus,
      }),
    ]);

    const items: IRevisionItem[] = [];

    // Map notes to revision items
    for (const note of notesRes.notes) {
      const isDue = Boolean(
        note.reviewStatus === "needs_revision" ||
          (note.nextReviewAt && note.nextReviewAt.split("T")[0] <= todayStr)
      );

      if (filter?.dueOnly && !isDue) continue;

      items.push({
        _id: note._id,
        type: "note",
        title: note.title,
        categoryOrTechnology: note.category,
        reviewStatus: note.reviewStatus,
        lastReviewedAt: note.lastReviewedAt,
        nextReviewAt: note.nextReviewAt,
        isDue,
      });
    }

    // Map questions to revision items
    for (const q of questionsRes.questions) {
      const isDue = Boolean(
        q.reviewStatus === "needs_revision" ||
          (q.nextReviewAt && q.nextReviewAt.split("T")[0] <= todayStr)
      );

      if (filter?.dueOnly && !isDue) continue;

      items.push({
        _id: q._id,
        type: "question",
        title: q.title,
        categoryOrTechnology: q.technology,
        reviewStatus: q.reviewStatus,
        lastReviewedAt: q.lastReviewedAt,
        nextReviewAt: q.nextReviewAt,
        isDue,
        difficulty: q.difficulty,
      });
    }

    // Sort: due items first, then by nextReviewAt or lastReviewedAt
    items.sort((a, b) => {
      if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
      const aDate = a.nextReviewAt || a.lastReviewedAt || "";
      const bDate = b.nextReviewAt || b.lastReviewedAt || "";
      return aDate > bDate ? 1 : -1;
    });

    const total = items.length;
    const skip = (page - 1) * limit;
    const paginated = items.slice(skip, skip + limit);

    return { items: paginated, total, page, limit };
  }

  static async getSummary(userId: string): Promise<IRevisionSummary> {
    const todayStr = new Date().toISOString().split("T")[0];

    const [notesRes, questionsRes] = await Promise.all([
      NoteRepository.findNotes(userId, { limit: 1000, page: 1, isArchived: false }),
      InterviewQuestionRepository.findQuestions(userId, { limit: 1000, page: 1, isArchived: false }),
    ]);

    const notes = notesRes.notes;
    const questions = questionsRes.questions;

    let totalBookmarked = 0;
    let needsRevisionCount = 0;
    let dueForReviewCount = 0;
    let masteredCount = 0;
    let learningCount = 0;
    let notStartedCount = 0;

    for (const n of notes) {
      if (n.isBookmarked) totalBookmarked++;
      if (n.reviewStatus === "needs_revision") needsRevisionCount++;
      if (n.reviewStatus === "mastered") masteredCount++;
      if (n.reviewStatus === "learning") learningCount++;
      if (n.reviewStatus === "not_started") notStartedCount++;
      if (
        n.reviewStatus === "needs_revision" ||
        (n.nextReviewAt && n.nextReviewAt.split("T")[0] <= todayStr)
      ) {
        dueForReviewCount++;
      }
    }

    for (const q of questions) {
      if (q.isBookmarked) totalBookmarked++;
      if (q.reviewStatus === "needs_revision") needsRevisionCount++;
      if (q.reviewStatus === "mastered") masteredCount++;
      if (q.reviewStatus === "learning") learningCount++;
      if (q.reviewStatus === "not_started") notStartedCount++;
      if (
        q.reviewStatus === "needs_revision" ||
        (q.nextReviewAt && q.nextReviewAt.split("T")[0] <= todayStr)
      ) {
        dueForReviewCount++;
      }
    }

    return {
      totalNotes: notes.length,
      totalQuestions: questions.length,
      totalBookmarked,
      needsRevisionCount,
      dueForReviewCount,
      masteredCount,
      learningCount,
      notStartedCount,
    };
  }
}
