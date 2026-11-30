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

export class NotesApi {
  // --- Notes ---
  static async listNotes(filter?: NoteQueryInput): Promise<{ notes: IInterviewNote[]; total: number; page: number; limit: number }> {
    const params = new URLSearchParams();
    if (filter?.category) params.set("category", filter.category);
    if (filter?.search) params.set("search", filter.search);
    if (filter?.tag) params.set("tag", filter.tag);
    if (filter?.noteType) params.set("noteType", filter.noteType);
    if (filter?.isPinned !== undefined) params.set("isPinned", filter.isPinned.toString());
    if (filter?.isBookmarked !== undefined) params.set("isBookmarked", filter.isBookmarked.toString());
    if (filter?.isArchived !== undefined) params.set("isArchived", filter.isArchived.toString());
    if (filter?.reviewStatus) params.set("reviewStatus", filter.reviewStatus);
    if (filter?.sortBy) params.set("sortBy", filter.sortBy);
    if (filter?.sortOrder) params.set("sortOrder", filter.sortOrder);
    if (filter?.limit) params.set("limit", filter.limit.toString());
    if (filter?.page) params.set("page", filter.page.toString());

    const res = await fetch(`/api/v1/notes?${params.toString()}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to fetch notes");
    return {
      notes: json.data || [],
      total: json.meta?.total || 0,
      page: json.meta?.page || 1,
      limit: json.meta?.limit || 20,
    };
  }

  static async getNote(id: string): Promise<IInterviewNote> {
    const res = await fetch(`/api/v1/notes/${id}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Note not found");
    return json.data;
  }

  static async createNote(input: CreateNoteInput): Promise<IInterviewNote> {
    const res = await fetch("/api/v1/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to create note");
    return json.data;
  }

  static async updateNote(id: string, input: UpdateNoteInput): Promise<IInterviewNote> {
    const res = await fetch(`/api/v1/notes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to update note");
    return json.data;
  }

  static async deleteNote(id: string): Promise<void> {
    const res = await fetch(`/api/v1/notes/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to delete note");
  }

  static async togglePin(id: string): Promise<IInterviewNote> {
    const res = await fetch(`/api/v1/notes/${id}/pin`, { method: "POST" });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to toggle pin");
    return json.data;
  }

  static async toggleBookmark(id: string): Promise<IInterviewNote> {
    const res = await fetch(`/api/v1/notes/${id}/bookmark`, { method: "POST" });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to toggle bookmark");
    return json.data;
  }

  static async archiveNote(id: string): Promise<IInterviewNote> {
    const res = await fetch(`/api/v1/notes/${id}/archive`, { method: "POST" });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to archive note");
    return json.data;
  }

  static async restoreNote(id: string): Promise<IInterviewNote> {
    const res = await fetch(`/api/v1/notes/${id}/restore`, { method: "POST" });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to restore note");
    return json.data;
  }

  // --- Interview Questions ---
  static async listQuestions(filter?: QuestionQueryInput): Promise<{ questions: IInterviewQuestion[]; total: number; page: number; limit: number }> {
    const params = new URLSearchParams();
    if (filter?.technology) params.set("technology", filter.technology);
    if (filter?.topic) params.set("topic", filter.topic);
    if (filter?.difficulty) params.set("difficulty", filter.difficulty);
    if (filter?.search) params.set("search", filter.search);
    if (filter?.tag) params.set("tag", filter.tag);
    if (filter?.isBookmarked !== undefined) params.set("isBookmarked", filter.isBookmarked.toString());
    if (filter?.isArchived !== undefined) params.set("isArchived", filter.isArchived.toString());
    if (filter?.reviewStatus) params.set("reviewStatus", filter.reviewStatus);
    if (filter?.sortBy) params.set("sortBy", filter.sortBy);
    if (filter?.sortOrder) params.set("sortOrder", filter.sortOrder);
    if (filter?.limit) params.set("limit", filter.limit.toString());
    if (filter?.page) params.set("page", filter.page.toString());

    const res = await fetch(`/api/v1/interview-questions?${params.toString()}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to fetch questions");
    return {
      questions: json.data || [],
      total: json.meta?.total || 0,
      page: json.meta?.page || 1,
      limit: json.meta?.limit || 20,
    };
  }

  static async getQuestion(id: string): Promise<IInterviewQuestion> {
    const res = await fetch(`/api/v1/interview-questions/${id}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Question not found");
    return json.data;
  }

  static async createQuestion(input: CreateInterviewQuestionInput): Promise<IInterviewQuestion> {
    const res = await fetch("/api/v1/interview-questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to create question");
    return json.data;
  }

  static async updateQuestion(id: string, input: UpdateInterviewQuestionInput): Promise<IInterviewQuestion> {
    const res = await fetch(`/api/v1/interview-questions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to update question");
    return json.data;
  }

  static async deleteQuestion(id: string): Promise<void> {
    const res = await fetch(`/api/v1/interview-questions/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to delete question");
  }

  static async toggleQuestionBookmark(id: string): Promise<IInterviewQuestion> {
    const res = await fetch(`/api/v1/interview-questions/${id}/bookmark`, { method: "POST" });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to toggle bookmark");
    return json.data;
  }

  static async reviewQuestion(id: string, input: ReviewQuestionInput): Promise<IInterviewQuestion> {
    const res = await fetch(`/api/v1/interview-questions/${id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to record review");
    return json.data;
  }

  // --- Revisions ---
  static async listRevisions(filter?: {
    reviewStatus?: string;
    dueOnly?: boolean;
    limit?: number;
    page?: number;
  }): Promise<{ items: IRevisionItem[]; total: number; page: number; limit: number }> {
    const params = new URLSearchParams();
    if (filter?.reviewStatus) params.set("reviewStatus", filter.reviewStatus);
    if (filter?.dueOnly) params.set("dueOnly", "true");
    if (filter?.limit) params.set("limit", filter.limit.toString());
    if (filter?.page) params.set("page", filter.page.toString());

    const res = await fetch(`/api/v1/revisions?${params.toString()}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to fetch revision queue");
    return {
      items: json.data || [],
      total: json.meta?.total || 0,
      page: json.meta?.page || 1,
      limit: json.meta?.limit || 20,
    };
  }

  static async getRevisionSummary(): Promise<IRevisionSummary> {
    const res = await fetch("/api/v1/revisions/summary");
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to fetch revision summary");
    return json.data;
  }
}
