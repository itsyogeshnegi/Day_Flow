"use server";

import { NotesService } from "@/server/services/notes.service";
import { InterviewQuestionService } from "@/server/services/interview-question.service";
import { RevisionService } from "@/server/services/revision.service";
import {
  createNoteSchema,
  updateNoteSchema,
  noteQuerySchema,
  CreateNoteInput,
  UpdateNoteInput,
  NoteQueryInput,
} from "@/server/validators/note.validator";
import {
  createInterviewQuestionSchema,
  updateInterviewQuestionSchema,
  reviewQuestionSchema,
  questionQuerySchema,
  CreateInterviewQuestionInput,
  UpdateInterviewQuestionInput,
  ReviewQuestionInput,
  QuestionQueryInput,
} from "@/server/validators/interview-question.validator";
import { requireAuthUser, serialize } from "./_action-utils";

export async function listNotesAction(filter?: NoteQueryInput) {
  const user = await requireAuthUser();
  const parsed = noteQuerySchema.safeParse(filter || {});
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const result = await NotesService.listNotes(user.userId, parsed.data);
  return serialize({
    notes: result.notes,
    total: result.total,
    page: result.page,
    limit: result.limit,
  });
}

export async function getNoteAction(id: string) {
  const user = await requireAuthUser();
  const note = await NotesService.getNote(user.userId, id);
  if (!note) throw new Error("Note not found");
  return serialize(note);
}

export async function createNoteAction(input: CreateNoteInput) {
  const user = await requireAuthUser();
  const parsed = createNoteSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const note = await NotesService.createNote(user.userId, parsed.data);
  return serialize(note);
}

export async function updateNoteAction(id: string, input: UpdateNoteInput) {
  const user = await requireAuthUser();
  const parsed = updateNoteSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const note = await NotesService.updateNote(user.userId, id, parsed.data);
  return serialize(note);
}

export async function deleteNoteAction(id: string) {
  const user = await requireAuthUser();
  await NotesService.deleteNote(user.userId, id);
  return { deleted: true };
}

export async function togglePinNoteAction(id: string) {
  const user = await requireAuthUser();
  const note = await NotesService.togglePin(user.userId, id);
  return serialize(note);
}

export async function toggleBookmarkNoteAction(id: string) {
  const user = await requireAuthUser();
  const note = await NotesService.toggleBookmark(user.userId, id);
  return serialize(note);
}

export async function archiveNoteAction(id: string) {
  const user = await requireAuthUser();
  const note = await NotesService.archiveNote(user.userId, id);
  return serialize(note);
}

export async function restoreNoteAction(id: string) {
  const user = await requireAuthUser();
  const note = await NotesService.restoreNote(user.userId, id);
  return serialize(note);
}

export async function exportNoteAction(id: string) {
  const user = await requireAuthUser();
  const exportData = await NotesService.exportNote(user.userId, id);
  return serialize(exportData);
}

export async function listQuestionsAction(filter?: QuestionQueryInput) {
  const user = await requireAuthUser();
  const parsed = questionQuerySchema.safeParse(filter || {});
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const result = await InterviewQuestionService.listQuestions(user.userId, parsed.data);
  return serialize({
    questions: result.questions,
    total: result.total,
    page: result.page,
    limit: result.limit,
  });
}

export async function getQuestionAction(id: string) {
  const user = await requireAuthUser();
  const q = await InterviewQuestionService.getQuestion(user.userId, id);
  if (!q) throw new Error("Question not found");
  return serialize(q);
}

export async function createQuestionAction(input: CreateInterviewQuestionInput) {
  const user = await requireAuthUser();
  const parsed = createInterviewQuestionSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const q = await InterviewQuestionService.createQuestion(user.userId, parsed.data);
  return serialize(q);
}

export async function updateQuestionAction(id: string, input: UpdateInterviewQuestionInput) {
  const user = await requireAuthUser();
  const parsed = updateInterviewQuestionSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const q = await InterviewQuestionService.updateQuestion(user.userId, id, parsed.data);
  return serialize(q);
}

export async function deleteQuestionAction(id: string) {
  const user = await requireAuthUser();
  await InterviewQuestionService.deleteQuestion(user.userId, id);
  return { deleted: true };
}

export async function toggleBookmarkQuestionAction(id: string) {
  const user = await requireAuthUser();
  const q = await InterviewQuestionService.toggleBookmark(user.userId, id);
  return serialize(q);
}

export async function reviewQuestionAction(id: string, input: ReviewQuestionInput) {
  const user = await requireAuthUser();
  const parsed = reviewQuestionSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const q = await InterviewQuestionService.reviewQuestion(user.userId, id, parsed.data);
  return serialize(q);
}

export async function getRevisionsAction(filter?: {
  reviewStatus?: any;
  dueOnly?: boolean;
  limit?: number;
  page?: number;
}) {
  const user = await requireAuthUser();
  const result = await RevisionService.getRevisionItems(user.userId, {
    reviewStatus: filter?.reviewStatus,
    dueOnly: filter?.dueOnly,
    limit: filter?.limit ?? 20,
    page: filter?.page ?? 1,
  });
  return serialize({
    items: result.items,
    total: result.total,
    page: result.page,
    limit: result.limit,
  });
}

export async function getRevisionSummaryAction() {
  const user = await requireAuthUser();
  const summary = await RevisionService.getSummary(user.userId);
  return serialize(summary);
}
