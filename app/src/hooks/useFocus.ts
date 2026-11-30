import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClient } from "@/services/api/client";
import { IFocusSession, IFocusSettings } from "@/types";

export const FOCUS_QUERY_KEYS = {
  all: ["focus-sessions"] as const,
  active: () => [...FOCUS_QUERY_KEYS.all, "active"] as const,
  stats: () => [...FOCUS_QUERY_KEYS.all, "stats"] as const,
  settings: () => [...FOCUS_QUERY_KEYS.all, "settings"] as const,
};

export function useActiveFocusSession() {
  return useQuery({
    queryKey: FOCUS_QUERY_KEYS.active(),
    queryFn: async () => {
      const res = await ApiClient.get<{ success: boolean; data: IFocusSession | null }>(
        "/focus-sessions/active"
      );
      return res.data;
    },
    refetchInterval: 10000, // Poll active session periodically for background reconciliation
  });
}

export function useFocusStats() {
  return useQuery({
    queryKey: FOCUS_QUERY_KEYS.stats(),
    queryFn: async () => {
      const res = await ApiClient.get<{ success: boolean; data: any }>("/focus-sessions/stats");
      return res.data;
    },
  });
}

export function useFocusSettings() {
  return useQuery({
    queryKey: FOCUS_QUERY_KEYS.settings(),
    queryFn: async () => {
      const res = await ApiClient.get<{ success: boolean; data: IFocusSettings }>(
        "/focus-sessions/settings"
      );
      return res.data;
    },
  });
}

export function useStartFocusSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      mode: "focus" | "short_break" | "long_break";
      durationMinutes: number;
      taskId?: string | null;
      notes?: string;
    }) => {
      const res = await ApiClient.post<{ success: boolean; data: IFocusSession }>(
        "/focus-sessions",
        payload
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: FOCUS_QUERY_KEYS.all });
    },
  });
}

export function usePauseFocusSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await ApiClient.post<{ success: boolean; data: IFocusSession }>(
        `/focus-sessions/${id}/pause`,
        {}
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: FOCUS_QUERY_KEYS.all });
    },
  });
}

export function useResumeFocusSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await ApiClient.post<{ success: boolean; data: IFocusSession }>(
        `/focus-sessions/${id}/resume`,
        {}
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: FOCUS_QUERY_KEYS.all });
    },
  });
}

export function useCompleteFocusSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, completionType }: { id: string; completionType?: "natural" | "early" }) => {
      const res = await ApiClient.post<{ success: boolean; data: IFocusSession }>(
        `/focus-sessions/${id}/complete`,
        { completionType: completionType || "natural" }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: FOCUS_QUERY_KEYS.all });
    },
  });
}

export function useInterruptFocusSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await ApiClient.post<{ success: boolean; data: IFocusSession }>(
        `/focus-sessions/${id}/interrupt`,
        {}
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: FOCUS_QUERY_KEYS.all });
    },
  });
}

export function useSkipFocusBreak() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await ApiClient.post<{ success: boolean; data: IFocusSession }>(
        `/focus-sessions/${id}/skip`,
        {}
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: FOCUS_QUERY_KEYS.all });
    },
  });
}
