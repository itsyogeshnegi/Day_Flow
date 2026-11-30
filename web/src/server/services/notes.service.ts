import { NoteRepository } from "../repositories/note.repository";
import { IInterviewNote } from "@/types";
import { CreateNoteInput, UpdateNoteInput, NoteQueryInput } from "../validators/note.validator";

export class NotesService {
  static async listNotes(
    userId: string,
    filter?: NoteQueryInput
  ): Promise<{ notes: IInterviewNote[]; total: number; page: number; limit: number }> {
    return NoteRepository.findNotes(userId, filter);
  }

  static async getNote(userId: string, id: string): Promise<IInterviewNote> {
    const note = await NoteRepository.findById(userId, id);
    if (!note) {
      const err = new Error("Note not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }
    return note;
  }

  static async createNote(userId: string, input: CreateNoteInput): Promise<IInterviewNote> {
    return NoteRepository.createNote(userId, input);
  }

  static async updateNote(
    userId: string,
    id: string,
    input: UpdateNoteInput
  ): Promise<IInterviewNote> {
    const updated = await NoteRepository.updateNote(userId, id, input);
    if (!updated) {
      const err = new Error("Note not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }
    return updated;
  }

  static async deleteNote(userId: string, id: string): Promise<void> {
    const deleted = await NoteRepository.deleteNote(userId, id);
    if (!deleted) {
      const err = new Error("Note not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }
  }

  static async togglePin(userId: string, id: string): Promise<IInterviewNote> {
    const updated = await NoteRepository.togglePin(userId, id);
    if (!updated) {
      const err = new Error("Note not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }
    return updated;
  }

  static async toggleBookmark(userId: string, id: string): Promise<IInterviewNote> {
    const updated = await NoteRepository.toggleBookmark(userId, id);
    if (!updated) {
      const err = new Error("Note not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }
    return updated;
  }

  static async archiveNote(userId: string, id: string): Promise<IInterviewNote> {
    const updated = await NoteRepository.archiveNote(userId, id);
    if (!updated) {
      const err = new Error("Note not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }
    return updated;
  }

  static async restoreNote(userId: string, id: string): Promise<IInterviewNote> {
    const updated = await NoteRepository.restoreNote(userId, id);
    if (!updated) {
      const err = new Error("Note not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }
    return updated;
  }

  static async markReviewed(
    userId: string,
    id: string,
    reviewStatus: "not_started" | "learning" | "needs_revision" | "mastered",
    nextReviewAt?: string | null
  ): Promise<IInterviewNote> {
    return this.updateNote(userId, id, {
      reviewStatus,
      lastReviewedAt: new Date().toISOString(),
      nextReviewAt: nextReviewAt || null,
    });
  }

  static async exportNote(
    userId: string,
    id: string
  ): Promise<{ filename: string; content: string; mimeType: string }> {
    const note = await this.getNote(userId, id);
    const sanitizedTitle = note.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const filename = `${sanitizedTitle}.md`;

    const content = `---
title: "${note.title}"
category: "${note.category}"
type: "${note.noteType}"
tags: [${note.tags.map((t) => `"${t}"`).join(", ")}]
status: "${note.status}"
reviewStatus: "${note.reviewStatus}"
updatedAt: "${note.updatedAt}"
---

# ${note.title}

${note.description ? `> ${note.description}\n` : ""}

${note.contentMarkdown}
`;

    return {
      filename,
      content,
      mimeType: "text/markdown; charset=utf-8",
    };
  }
}
