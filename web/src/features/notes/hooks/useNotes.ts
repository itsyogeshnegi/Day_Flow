import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { NotesApi } from "../services/notes.api";
import { NoteQueryInput, CreateNoteInput, UpdateNoteInput } from "@/server/validators/note.validator";
import {
  QuestionQueryInput,
  CreateInterviewQuestionInput,
  UpdateInterviewQuestionInput,
  ReviewQuestionInput,
} from "@/server/validators/interview-question.validator";

export const NOTES_QUERY_KEYS = {
  all: ["notes-feature"] as const,
  notesList: (filter?: NoteQueryInput) => [...NOTES_QUERY_KEYS.all, "notes", filter] as const,
  noteDetail: (id: string) => [...NOTES_QUERY_KEYS.all, "note", id] as const,
  questionsList: (filter?: QuestionQueryInput) => [...NOTES_QUERY_KEYS.all, "questions", filter] as const,
  questionDetail: (id: string) => [...NOTES_QUERY_KEYS.all, "question", id] as const,
  revisions: (filter?: { reviewStatus?: string; dueOnly?: boolean }) =>
    [...NOTES_QUERY_KEYS.all, "revisions", filter] as const,
  revisionSummary: () => [...NOTES_QUERY_KEYS.all, "revision-summary"] as const,
};

export function useNotes(filter?: NoteQueryInput) {
  return useQuery({
    queryKey: NOTES_QUERY_KEYS.notesList(filter),
    queryFn: () => NotesApi.listNotes(filter),
    staleTime: 10000,
  });
}

export function useNoteDetails(id?: string) {
  return useQuery({
    queryKey: NOTES_QUERY_KEYS.noteDetail(id || ""),
    queryFn: () => NotesApi.getNote(id!),
    enabled: !!id,
  });
}

export function useInterviewQuestions(filter?: QuestionQueryInput) {
  return useQuery({
    queryKey: NOTES_QUERY_KEYS.questionsList(filter),
    queryFn: () => NotesApi.listQuestions(filter),
    staleTime: 10000,
  });
}

export function useInterviewQuestionDetails(id?: string) {
  return useQuery({
    queryKey: NOTES_QUERY_KEYS.questionDetail(id || ""),
    queryFn: () => NotesApi.getQuestion(id!),
    enabled: !!id,
  });
}

export function useRevisions(filter?: { reviewStatus?: string; dueOnly?: boolean; limit?: number; page?: number }) {
  return useQuery({
    queryKey: NOTES_QUERY_KEYS.revisions(filter),
    queryFn: () => NotesApi.listRevisions(filter),
    staleTime: 10000,
  });
}

export function useRevisionSummary() {
  return useQuery({
    queryKey: NOTES_QUERY_KEYS.revisionSummary(),
    queryFn: () => NotesApi.getRevisionSummary(),
    staleTime: 15000,
  });
}

export function useNoteMutations() {
  const queryClient = useQueryClient();

  const invalidateAllNotes = () => {
    queryClient.invalidateQueries({ queryKey: NOTES_QUERY_KEYS.all });
    queryClient.invalidateQueries({ queryKey: ["today"] });
  };

  const createNoteMutation = useMutation({
    mutationFn: (input: CreateNoteInput) => NotesApi.createNote(input),
    onSuccess: () => invalidateAllNotes(),
  });

  const updateNoteMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateNoteInput }) => NotesApi.updateNote(id, input),
    onSuccess: () => invalidateAllNotes(),
  });

  const deleteNoteMutation = useMutation({
    mutationFn: (id: string) => NotesApi.deleteNote(id),
    onSuccess: () => invalidateAllNotes(),
  });

  const togglePinMutation = useMutation({
    mutationFn: (id: string) => NotesApi.togglePin(id),
    onSuccess: () => invalidateAllNotes(),
  });

  const toggleBookmarkMutation = useMutation({
    mutationFn: (id: string) => NotesApi.toggleBookmark(id),
    onSuccess: () => invalidateAllNotes(),
  });

  const archiveNoteMutation = useMutation({
    mutationFn: (id: string) => NotesApi.archiveNote(id),
    onSuccess: () => invalidateAllNotes(),
  });

  const restoreNoteMutation = useMutation({
    mutationFn: (id: string) => NotesApi.restoreNote(id),
    onSuccess: () => invalidateAllNotes(),
  });

  return {
    createNote: createNoteMutation.mutateAsync,
    isCreating: createNoteMutation.isPending,
    updateNote: updateNoteMutation.mutateAsync,
    isUpdating: updateNoteMutation.isPending,
    deleteNote: deleteNoteMutation.mutateAsync,
    isDeleting: deleteNoteMutation.isPending,
    togglePin: togglePinMutation.mutateAsync,
    isTogglingPin: togglePinMutation.isPending,
    toggleBookmark: toggleBookmarkMutation.mutateAsync,
    isTogglingBookmark: toggleBookmarkMutation.isPending,
    archiveNote: archiveNoteMutation.mutateAsync,
    isArchiving: archiveNoteMutation.isPending,
    restoreNote: restoreNoteMutation.mutateAsync,
    isRestoring: restoreNoteMutation.isPending,
  };
}

export function useInterviewQuestionMutations() {
  const queryClient = useQueryClient();

  const invalidateQuestions = () => {
    queryClient.invalidateQueries({ queryKey: NOTES_QUERY_KEYS.all });
    queryClient.invalidateQueries({ queryKey: ["today"] });
  };

  const createQuestionMutation = useMutation({
    mutationFn: (input: CreateInterviewQuestionInput) => NotesApi.createQuestion(input),
    onSuccess: () => invalidateQuestions(),
  });

  const updateQuestionMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateInterviewQuestionInput }) =>
      NotesApi.updateQuestion(id, input),
    onSuccess: () => invalidateQuestions(),
  });

  const deleteQuestionMutation = useMutation({
    mutationFn: (id: string) => NotesApi.deleteQuestion(id),
    onSuccess: () => invalidateQuestions(),
  });

  const toggleBookmarkMutation = useMutation({
    mutationFn: (id: string) => NotesApi.toggleQuestionBookmark(id),
    onSuccess: () => invalidateQuestions(),
  });

  const reviewQuestionMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: ReviewQuestionInput }) =>
      NotesApi.reviewQuestion(id, input),
    onSuccess: () => invalidateQuestions(),
  });

  return {
    createQuestion: createQuestionMutation.mutateAsync,
    isCreating: createQuestionMutation.isPending,
    updateQuestion: updateQuestionMutation.mutateAsync,
    isUpdating: updateQuestionMutation.isPending,
    deleteQuestion: deleteQuestionMutation.mutateAsync,
    isDeleting: deleteQuestionMutation.isPending,
    toggleBookmark: toggleBookmarkMutation.mutateAsync,
    isTogglingBookmark: toggleBookmarkMutation.isPending,
    reviewQuestion: reviewQuestionMutation.mutateAsync,
    isReviewing: reviewQuestionMutation.isPending,
  };
}
