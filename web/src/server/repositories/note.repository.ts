import { connectToDatabase } from "@/server/db/mongodb";
import { InterviewNoteModel, IInterviewNoteDocument } from "@/server/models/InterviewNote";
import { memoryDb } from "./memoryStore";
import { escapeRegex } from "@/server/utils/crypto";
import { IInterviewNote, NoteCategory } from "@/types";
import { CreateNoteInput, UpdateNoteInput, NoteQueryInput } from "../validators/note.validator";

function docToNote(d: any): IInterviewNote {
  return {
    _id: d._id ? d._id.toString() : d.id,
    userId: d.userId,
    title: d.title,
    description: d.description || "",
    category: d.category,
    contentMarkdown: d.contentMarkdown || "",
    tags: Array.isArray(d.tags) ? d.tags : [],
    noteType: d.noteType || "concept",
    isPinned: Boolean(d.isPinned),
    isBookmarked: Boolean(d.isBookmarked),
    isArchived: Boolean(d.isArchived),
    status: d.status || "published",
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
    reviewStatus: d.reviewStatus || "not_started",
    createdAt: d.createdAt instanceof Date ? d.createdAt.toISOString() : d.createdAt,
    updatedAt: d.updatedAt instanceof Date ? d.updatedAt.toISOString() : d.updatedAt,
  };
}

export class NoteRepository {
  static async findNotes(userId: string, category?: string, search?: string): Promise<IInterviewNote[]>;
  static async findNotes(
    userId: string,
    filter?: NoteQueryInput
  ): Promise<{ notes: IInterviewNote[]; total: number; page: number; limit: number }>;
  static async findNotes(
    userId: string,
    filterOrCategory?: NoteQueryInput | string,
    search?: string
  ): Promise<any> {
    const isLegacy = typeof filterOrCategory === "string" || search !== undefined;
    const filter: NoteQueryInput = isLegacy
      ? {
          category: typeof filterOrCategory === "string" ? filterOrCategory : undefined,
          search,
          isArchived: false,
          limit: 100,
          page: 1,
        }
      : (filterOrCategory as NoteQueryInput) || { limit: 20, page: 1, isArchived: false };

    const db = await connectToDatabase();
    const query: any = { userId };

    if (filter.isArchived !== undefined) {
      query.isArchived = filter.isArchived;
    }
    if (filter.category && filter.category !== "all") {
      query.category = filter.category;
    }
    if (filter.tag) {
      query.tags = filter.tag;
    }
    if (filter.noteType) {
      query.noteType = filter.noteType;
    }
    if (filter.isPinned !== undefined) {
      query.isPinned = filter.isPinned;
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
        { description: { $regex: safeSearch, $options: "i" } },
        { contentMarkdown: { $regex: safeSearch, $options: "i" } },
        { tags: { $in: [new RegExp(safeSearch, "i")] } },
      ];
    }

    const page = filter.page || 1;
    const limit = filter.limit || 20;
    const skip = (page - 1) * limit;

    const sortField = filter.sortBy || "updatedAt";
    const sortDir = filter.sortOrder === "asc" ? 1 : -1;
    const sortOptions: any = { isPinned: -1, [sortField]: sortDir };

    if (db) {
      const [total, docs] = await Promise.all([
        InterviewNoteModel.countDocuments(query),
        InterviewNoteModel.find(query)
          .sort(sortOptions)
          .skip(skip)
          .limit(limit)
          .lean()
          .exec(),
      ]);

      const notes = docs.map(docToNote);
      if (isLegacy) return notes;
      return { notes, total, page, limit };
    }

    // In-memory fallback
    let list = memoryDb.notes.filter((n) => n.userId === userId);
    if (filter.isArchived !== undefined) {
      list = list.filter((n) => Boolean(n.isArchived) === filter.isArchived);
    }
    if (filter.category && filter.category !== "all") {
      list = list.filter((n) => n.category.toLowerCase() === filter.category!.toLowerCase());
    }
    if (filter.tag) {
      list = list.filter((n) => n.tags?.includes(filter.tag!));
    }
    if (filter.noteType) {
      list = list.filter((n) => n.noteType === filter.noteType);
    }
    if (filter.isPinned !== undefined) {
      list = list.filter((n) => Boolean(n.isPinned) === filter.isPinned);
    }
    if (filter.isBookmarked !== undefined) {
      list = list.filter((n) => Boolean(n.isBookmarked) === filter.isBookmarked);
    }
    if (filter.reviewStatus) {
      list = list.filter((n) => n.reviewStatus === filter.reviewStatus);
    }
    if (filter.search) {
      const s = filter.search.toLowerCase();
      list = list.filter(
        (n) =>
          n.title.toLowerCase().includes(s) ||
          (n.description && n.description.toLowerCase().includes(s)) ||
          n.contentMarkdown.toLowerCase().includes(s) ||
          n.tags?.some((t) => t.toLowerCase().includes(s))
      );
    }

    list.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      const aVal = (a as any)[sortField] || "";
      const bVal = (b as any)[sortField] || "";
      if (sortDir === 1) return aVal > bVal ? 1 : -1;
      return aVal < bVal ? 1 : -1;
    });

    const total = list.length;
    const paginated = list.slice(skip, skip + limit);
    const notes = paginated.map(docToNote);

    if (isLegacy) return notes;
    return { notes, total, page, limit };
  }

  static async findById(userId: string, id: string): Promise<IInterviewNote | null> {
    const db = await connectToDatabase();
    if (db) {
      const doc = await InterviewNoteModel.findOne({ _id: id, userId }).lean().exec();
      return doc ? docToNote(doc) : null;
    }
    const mem = memoryDb.notes.find((n) => n._id === id && n.userId === userId);
    return mem ? { ...mem } : null;
  }

  static async createNote(userId: string, input: CreateNoteInput): Promise<IInterviewNote> {
    const db = await connectToDatabase();
    const now = new Date();

    if (db) {
      const doc = await InterviewNoteModel.create({
        ...input,
        userId,
        createdAt: now,
        updatedAt: now,
      });
      return docToNote(doc.toObject());
    }

    const note: IInterviewNote = {
      _id: `note_${Date.now()}`,
      userId,
      title: input.title,
      description: input.description || "",
      category: input.category || "JavaScript",
      contentMarkdown: input.contentMarkdown || "",
      tags: input.tags || [],
      noteType: input.noteType || "concept",
      isPinned: Boolean(input.isPinned),
      isBookmarked: Boolean(input.isBookmarked),
      isArchived: false,
      status: input.status || "published",
      reviewStatus: input.reviewStatus || "not_started",
      lastReviewedAt: null,
      nextReviewAt: input.nextReviewAt || null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    memoryDb.notes.unshift(note);
    return { ...note };
  }

  static async updateNote(
    userId: string,
    noteId: string,
    input: UpdateNoteInput
  ): Promise<IInterviewNote | null> {
    const db = await connectToDatabase();
    if (db) {
      const updated = await InterviewNoteModel.findOneAndUpdate(
        { _id: noteId, userId },
        { $set: input },
        { new: true }
      )
        .lean()
        .exec();

      return updated ? docToNote(updated) : null;
    }

    const index = memoryDb.notes.findIndex((n) => n._id === noteId && n.userId === userId);
    if (index === -1) return null;

    const existing = memoryDb.notes[index];
    const updated: IInterviewNote = {
      ...existing,
      ...input,
      updatedAt: new Date().toISOString(),
    };

    memoryDb.notes[index] = updated;
    return { ...updated };
  }

  static async deleteNote(userId: string, noteId: string): Promise<boolean> {
    const db = await connectToDatabase();
    if (db) {
      const res = await InterviewNoteModel.deleteOne({ _id: noteId, userId }).exec();
      return (res.deletedCount || 0) > 0;
    }

    const index = memoryDb.notes.findIndex((n) => n._id === noteId && n.userId === userId);
    if (index === -1) return false;
    memoryDb.notes.splice(index, 1);
    return true;
  }

  static async togglePin(userId: string, noteId: string): Promise<IInterviewNote | null> {
    const note = await this.findById(userId, noteId);
    if (!note) return null;
    return this.updateNote(userId, noteId, { isPinned: !note.isPinned });
  }

  static async toggleBookmark(userId: string, noteId: string): Promise<IInterviewNote | null> {
    const note = await this.findById(userId, noteId);
    if (!note) return null;
    return this.updateNote(userId, noteId, { isBookmarked: !note.isBookmarked });
  }

  static async archiveNote(userId: string, noteId: string): Promise<IInterviewNote | null> {
    return this.updateNote(userId, noteId, { isArchived: true });
  }

  static async restoreNote(userId: string, noteId: string): Promise<IInterviewNote | null> {
    return this.updateNote(userId, noteId, { isArchived: false });
  }
}
