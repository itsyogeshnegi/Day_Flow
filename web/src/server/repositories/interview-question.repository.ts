import { connectToDatabase } from "@/server/db/mongodb";
import { InterviewQuestionModel, IInterviewQuestionDocument } from "@/server/models/InterviewQuestion";
import { memoryDb } from "./memoryStore";
import { escapeRegex } from "@/server/utils/crypto";
import { IInterviewQuestion, QuestionDifficulty, ReviewStatus } from "@/types";
import {
  CreateInterviewQuestionInput,
  UpdateInterviewQuestionInput,
  ReviewQuestionInput,
  QuestionQueryInput,
} from "../validators/interview-question.validator";

function docToQuestion(d: any): IInterviewQuestion {
  return {
    _id: d._id ? d._id.toString() : d.id,
    userId: d.userId,
    title: d.title,
    question: d.question,
    answerMarkdown: d.answerMarkdown || "",
    technology: d.technology,
    topic: d.topic || "General",
    difficulty: (d.difficulty as QuestionDifficulty) || "intermediate",
    tags: Array.isArray(d.tags) ? d.tags : [],
    codeExample: d.codeExample || null,
    isBookmarked: Boolean(d.isBookmarked),
    isArchived: Boolean(d.isArchived),
    reviewStatus: (d.reviewStatus as ReviewStatus) || "not_started",
    lastReviewedAt: d.lastReviewedAt
      ? d.lastReviewedAt instanceof Date
        ? d.lastReviewedAt.toISOString()
        : d.lastReviewedAt
      : null,
    nextReviewAt: d.nextReviewAt
      ? d.nextReviewAt instanceof Date
        ? d.nextReviewAt.toISOString()
        : d.nextReviewAt
      : null,
    createdAt: d.createdAt instanceof Date ? d.createdAt.toISOString() : d.createdAt,
    updatedAt: d.updatedAt instanceof Date ? d.updatedAt.toISOString() : d.updatedAt,
  };
}

export class InterviewQuestionRepository {
  static async findQuestions(
    userId: string,
    filter: QuestionQueryInput = { limit: 20, page: 1, isArchived: false }
  ): Promise<{ questions: IInterviewQuestion[]; total: number; page: number; limit: number }> {
    const db = await connectToDatabase();
    const query: any = { userId };

    if (filter.isArchived !== undefined) {
      query.isArchived = filter.isArchived;
    }
    if (filter.technology && filter.technology !== "all") {
      query.technology = filter.technology;
    }
    if (filter.topic && filter.topic !== "all") {
      query.topic = filter.topic;
    }
    if (filter.difficulty) {
      query.difficulty = filter.difficulty;
    }
    if (filter.tag) {
      query.tags = filter.tag;
    }
    if (filter.isBookmarked !== undefined) {
      query.isBookmarked = filter.isBookmarked;
    }
    if (filter.reviewStatus) {
      query.reviewStatus = filter.reviewStatus;
    }
    if (filter.search) {
      const safeSearch = escapeRegex(filter.search);
      query.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { question: { $regex: safeSearch, $options: "i" } },
        { answerMarkdown: { $regex: safeSearch, $options: "i" } },
        { topic: { $regex: safeSearch, $options: "i" } },
        { tags: { $in: [new RegExp(safeSearch, "i")] } },
      ];
    }

    const page = filter.page || 1;
    const limit = filter.limit || 20;
    const skip = (page - 1) * limit;

    const sortField = filter.sortBy || "updatedAt";
    const sortDir = filter.sortOrder === "asc" ? 1 : -1;
    const sortOptions: any = { [sortField]: sortDir };

    if (db) {
      const [total, docs] = await Promise.all([
        InterviewQuestionModel.countDocuments(query),
        InterviewQuestionModel.find(query)
          .sort(sortOptions)
          .skip(skip)
          .limit(limit)
          .lean()
          .exec(),
      ]);

      const questions = docs.map(docToQuestion);
      return { questions, total, page, limit };
    }

    // In-memory
    let list = (memoryDb.questions || []).filter((q) => q.userId === userId);
    if (filter.isArchived !== undefined) {
      list = list.filter((q) => Boolean(q.isArchived) === filter.isArchived);
    }
    if (filter.technology && filter.technology !== "all") {
      list = list.filter((q) => q.technology.toLowerCase() === filter.technology!.toLowerCase());
    }
    if (filter.topic && filter.topic !== "all") {
      list = list.filter((q) => q.topic.toLowerCase() === filter.topic!.toLowerCase());
    }
    if (filter.difficulty) {
      list = list.filter((q) => q.difficulty === filter.difficulty);
    }
    if (filter.tag) {
      list = list.filter((q) => q.tags?.includes(filter.tag!));
    }
    if (filter.isBookmarked !== undefined) {
      list = list.filter((q) => Boolean(q.isBookmarked) === filter.isBookmarked);
    }
    if (filter.reviewStatus) {
      list = list.filter((q) => q.reviewStatus === filter.reviewStatus);
    }
    if (filter.search) {
      const s = filter.search.toLowerCase();
      list = list.filter(
        (q) =>
          q.title.toLowerCase().includes(s) ||
          q.question.toLowerCase().includes(s) ||
          q.answerMarkdown.toLowerCase().includes(s) ||
          q.topic.toLowerCase().includes(s) ||
          q.tags?.some((t) => t.toLowerCase().includes(s))
      );
    }

    list.sort((a, b) => {
      const aVal = (a as any)[sortField] || "";
      const bVal = (b as any)[sortField] || "";
      if (sortDir === 1) return aVal > bVal ? 1 : -1;
      return aVal < bVal ? 1 : -1;
    });

    const total = list.length;
    const paginated = list.slice(skip, skip + limit);
    return { questions: paginated.map(docToQuestion), total, page, limit };
  }

  static async findById(userId: string, id: string): Promise<IInterviewQuestion | null> {
    const db = await connectToDatabase();
    if (db) {
      const doc = await InterviewQuestionModel.findOne({ _id: id, userId }).lean().exec();
      return doc ? docToQuestion(doc) : null;
    }
    const mem = (memoryDb.questions || []).find((q) => q._id === id && q.userId === userId);
    return mem ? { ...mem } : null;
  }

  static async createQuestion(
    userId: string,
    input: CreateInterviewQuestionInput
  ): Promise<IInterviewQuestion> {
    const db = await connectToDatabase();
    const now = new Date();

    if (db) {
      const doc = await InterviewQuestionModel.create({
        ...input,
        userId,
        createdAt: now,
        updatedAt: now,
      });
      return docToQuestion(doc.toObject());
    }

    const question: IInterviewQuestion = {
      _id: `q_${Date.now()}`,
      userId,
      title: input.title,
      question: input.question,
      answerMarkdown: input.answerMarkdown || "",
      technology: input.technology || "JavaScript",
      topic: input.topic || "General",
      difficulty: input.difficulty || "intermediate",
      tags: input.tags || [],
      codeExample: input.codeExample || null,
      isBookmarked: Boolean(input.isBookmarked),
      isArchived: false,
      reviewStatus: input.reviewStatus || "not_started",
      lastReviewedAt: null,
      nextReviewAt: input.nextReviewAt || null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    if (!memoryDb.questions) memoryDb.questions = [];
    memoryDb.questions.unshift(question);
    return { ...question };
  }

  static async updateQuestion(
    userId: string,
    questionId: string,
    input: UpdateInterviewQuestionInput
  ): Promise<IInterviewQuestion | null> {
    const db = await connectToDatabase();
    if (db) {
      const updated = await InterviewQuestionModel.findOneAndUpdate(
        { _id: questionId, userId },
        { $set: input },
        { new: true }
      )
        .lean()
        .exec();

      return updated ? docToQuestion(updated) : null;
    }

    if (!memoryDb.questions) memoryDb.questions = [];
    const index = memoryDb.questions.findIndex((q) => q._id === questionId && q.userId === userId);
    if (index === -1) return null;

    const existing = memoryDb.questions[index];
    const updated: IInterviewQuestion = {
      ...existing,
      ...input,
      updatedAt: new Date().toISOString(),
    };

    memoryDb.questions[index] = updated;
    return { ...updated };
  }

  static async deleteQuestion(userId: string, questionId: string): Promise<boolean> {
    const db = await connectToDatabase();
    if (db) {
      const res = await InterviewQuestionModel.deleteOne({ _id: questionId, userId }).exec();
      return (res.deletedCount || 0) > 0;
    }

    if (!memoryDb.questions) memoryDb.questions = [];
    const index = memoryDb.questions.findIndex((q) => q._id === questionId && q.userId === userId);
    if (index === -1) return false;
    memoryDb.questions.splice(index, 1);
    return true;
  }

  static async toggleBookmark(
    userId: string,
    questionId: string
  ): Promise<IInterviewQuestion | null> {
    const q = await this.findById(userId, questionId);
    if (!q) return null;
    return this.updateQuestion(userId, questionId, { isBookmarked: !q.isBookmarked });
  }

  static async updateReview(
    userId: string,
    questionId: string,
    input: ReviewQuestionInput
  ): Promise<IInterviewQuestion | null> {
    return this.updateQuestion(userId, questionId, {
      reviewStatus: input.reviewStatus,
      lastReviewedAt: new Date().toISOString(),
      nextReviewAt: input.nextReviewAt,
    });
  }
}
