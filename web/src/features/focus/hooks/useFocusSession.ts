import { useQuery } from "@tanstack/react-query";
import { FocusApi } from "../services/focus.api";
import { FocusQueryInput } from "@/server/validators/focus.validator";

export const FOCUS_QUERY_KEYS = {
  all: ["focus"] as const,
  active: () => [...FOCUS_QUERY_KEYS.all, "active"] as const,
  stats: () => [...FOCUS_QUERY_KEYS.all, "stats"] as const,
  settings: () => [...FOCUS_QUERY_KEYS.all, "settings"] as const,
  history: (filter?: FocusQueryInput) => [...FOCUS_QUERY_KEYS.all, "history", filter] as const,
};

export function useActiveFocusSession() {
  return useQuery({
    queryKey: FOCUS_QUERY_KEYS.active(),
    queryFn: () => FocusApi.getActiveSession(),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useFocusSessionHistory(filter?: FocusQueryInput) {
  return useQuery({
    queryKey: FOCUS_QUERY_KEYS.history(filter),
    queryFn: () => FocusApi.getHistory(filter),
    staleTime: 60_000,
  });
}

export function useFocusStats() {
  return useQuery({
    queryKey: FOCUS_QUERY_KEYS.stats(),
    queryFn: () => FocusApi.getStats(),
    staleTime: 60_000,
  });
}

export function useFocusSettings() {
  return useQuery({
    queryKey: FOCUS_QUERY_KEYS.settings(),
    queryFn: () => FocusApi.getSettings(),
    staleTime: 60000,
  });
}
