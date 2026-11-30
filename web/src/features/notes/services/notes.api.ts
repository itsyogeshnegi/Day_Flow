import {
  IInterviewNote,
  IInterviewQuestion,
  IRevisionItem,
  IRevisionSummary,
} from "../types/notes.types";
import { CreateNoteInput, UpdateNoteInput, NoteQueryInput } from "@/server/validators/note.validator";
import {
  CreateInterviewQuestionInput,
  UpdateInterviewQuestionInput,
  ReviewQuestionInput,
  QuestionQueryInput,
} from "@/server/validators/interview-question.validator";
import {
  listNotesAction,
  getNoteAction,
  createNoteAction,
  updateNoteAction,
  deleteNoteAction,
  togglePinNoteAction,
  toggleBookmarkNoteAction,
  archiveNoteAction,
  restoreNoteAction,
  exportNoteAction,
  listQuestionsAction,
  getQuestionAction,
  createQuestionAction,
  updateQuestionAction,
  deleteQuestionAction,
  toggleBookmarkQuestionAction,
  reviewQuestionAction,
  getRevisionsAction,
  getRevisionSummaryAction,
} from "@/app/actions/notes.actions";

export class NotesApi {
  // --- Notes ---
  static async listNotes(filter?: NoteQueryInput): Promise<{ notes: IInterviewNote[]; total: number; page: number; limit: number }> {
    return listNotesAction(filter);
  }

  static async getNote(id: string): Promise<IInterviewNote> {
    return getNoteAction(id);
  }

  static async createNote(input: CreateNoteInput): Promise<IInterviewNote> {
    return createNoteAction(input);
  }

  static async updateNote(id: string, input: UpdateNoteInput): Promise<IInterviewNote> {
    return updateNoteAction(id, input);
  }

  static async deleteNote(id: string): Promise<void> {
    await deleteNoteAction(id);
  }

  static async togglePin(id: string): Promise<IInterviewNote> {
    return togglePinNoteAction(id);
  }

  static async toggleBookmark(id: string): Promise<IInterviewNote> {
    return toggleBookmarkNoteAction(id);
  }

  static async archiveNote(id: string): Promise<IInterviewNote> {
    return archiveNoteAction(id);
  }

  static async restoreNote(id: string): Promise<IInterviewNote> {
    return restoreNoteAction(id);
  }

  static async exportNote(id: string) {
    return exportNoteAction(id);
  }

  // --- Interview Questions ---
  static async listQuestions(filter?: QuestionQueryInput): Promise<{ questions: IInterviewQuestion[]; total: number; page: number; limit: number }> {
    return listQuestionsAction(filter);
  }

  static async getQuestion(id: string): Promise<IInterviewQuestion> {
    return getQuestionAction(id);
  }

  static async createQuestion(input: CreateInterviewQuestionInput): Promise<IInterviewQuestion> {
    return createQuestionAction(input);
  }

  static async updateQuestion(id: string, input: UpdateInterviewQuestionInput): Promise<IInterviewQuestion> {
    return updateQuestionAction(id, input);
  }

  static async deleteQuestion(id: string): Promise<void> {
    await deleteQuestionAction(id);
  }

  static async toggleQuestionBookmark(id: string): Promise<IInterviewQuestion> {
    return toggleBookmarkQuestionAction(id);
  }

  static async toggleBookmarkQuestion(id: string): Promise<IInterviewQuestion> {
    return toggleBookmarkQuestionAction(id);
  }

  static async reviewQuestion(id: string, input: ReviewQuestionInput): Promise<IInterviewQuestion> {
    return reviewQuestionAction(id, input);
  }

  // --- Revision Queue ---
  static async listRevisions(filter?: { reviewStatus?: string; dueOnly?: boolean; limit?: number; page?: number }): Promise<{ items: IRevisionItem[]; total: number; page: number; limit: number }> {
    return getRevisionsAction(filter);
  }

  static async getRevisions(filter?: { reviewStatus?: string; dueOnly?: boolean; limit?: number; page?: number }): Promise<{ items: IRevisionItem[]; total: number; page: number; limit: number }> {
    return getRevisionsAction(filter);
  }

  static async getRevisionSummary(): Promise<IRevisionSummary> {
    return getRevisionSummaryAction();
  }
}
