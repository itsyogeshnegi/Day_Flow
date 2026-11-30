import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClient } from "@/services/api/client";
import {
  IInterviewNote,
  IInterviewQuestion,
  IRevisionSummary,
} from "@/types";

export const NOTES_QUERY_KEYS = {
  all: ["notes"] as const,
  list: (params?: Record<string, any>) => [...NOTES_QUERY_KEYS.all, "list", params] as const,
  questions: (params?: Record<string, any>) => [...NOTES_QUERY_KEYS.all, "questions", params] as const,
  revisionsSummary: () => [...NOTES_QUERY_KEYS.all, "revisions", "summary"] as const,
};

export function useNotes(params?: {
  category?: string;
  search?: string;
  isPinned?: boolean;
  isBookmarked?: boolean;
}) {
  return useQuery({
    queryKey: NOTES_QUERY_KEYS.list(params),
    queryFn: async () => {
      const res = await ApiClient.get<{ success: boolean; data: IInterviewNote[] }>(
        "/notes",
        params
      );
      return res.data || [];
    },
  });
}

export function useCreateNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      title: string;
      description?: string;
      category: string;
      contentMarkdown: string;
      tags?: string[];
      isPinned?: boolean;
      isBookmarked?: boolean;
    }) => {
      const res = await ApiClient.post<{ success: boolean; data: IInterviewNote }>(
        "/notes",
        payload
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: NOTES_QUERY_KEYS.all });
    },
  });
}

export function useDeleteNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await ApiClient.delete(`/notes/${id}`);
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: NOTES_QUERY_KEYS.all });
    },
  });
}

export function useToggleNotePin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await ApiClient.post<{ success: boolean; data: IInterviewNote }>(
        `/notes/${id}/pin`,
        {}
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: NOTES_QUERY_KEYS.all });
    },
  });
}

export function useToggleNoteBookmark() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await ApiClient.post<{ success: boolean; data: IInterviewNote }>(
        `/notes/${id}/bookmark`,
        {}
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: NOTES_QUERY_KEYS.all });
    },
  });
}

export function useInterviewQuestions(params?: {
  difficulty?: string;
  technology?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: NOTES_QUERY_KEYS.questions(params),
    queryFn: async () => {
      const res = await ApiClient.get<{ success: boolean; data: IInterviewQuestion[] }>(
        "/interview-questions",
        params
      );
      return res.data || [];
    },
  });
}

export function useCreateInterviewQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      title: string;
      question: string;
      answerMarkdown: string;
      technology: string;
      difficulty?: "beginner" | "intermediate" | "advanced";
      codeExample?: string;
      tags?: string[];
    }) => {
      const res = await ApiClient.post<{ success: boolean; data: IInterviewQuestion }>(
        "/interview-questions",
        payload
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: NOTES_QUERY_KEYS.all });
    },
  });
}

export function useReviewInterviewQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: "mastered" | "learning" | "needs_revision";
    }) => {
      const res = await ApiClient.post<{ success: boolean; data: IInterviewQuestion }>(
        `/interview-questions/${id}/review`,
        { status }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: NOTES_QUERY_KEYS.all });
    },
  });
}

export function useRevisionSummary() {
  return useQuery({
    queryKey: NOTES_QUERY_KEYS.revisionsSummary(),
    queryFn: async () => {
      const res = await ApiClient.get<{ success: boolean; data: IRevisionSummary }>(
        "/revisions/summary"
      );
      return res.data;
    },
  });
}
