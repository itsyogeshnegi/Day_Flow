"use client";

import { useQuery } from "@tanstack/react-query";
import { HabitApiClient } from "../services/habit.api";
import {
  IHabitWithStatus,
  IHabitLog,
  IHabitStats,
  IHabitSummary,
} from "@/types";
import {
  checkAndFetchVersioned,
  readClientSnapshot,
  stableClientKey,
} from "@/lib/swr-cache";

export const HABIT_QUERY_KEYS = {
  all: ["habits"] as const,
  lists: () => [...HABIT_QUERY_KEYS.all, "list"] as const,
  list: (params: Record<string, any>) => [...HABIT_QUERY_KEYS.lists(), params] as const,
  today: (date?: string) => [...HABIT_QUERY_KEYS.all, "today", date || "current"] as const,
  details: () => [...HABIT_QUERY_KEYS.all, "detail"] as const,
  detail: (id: string) => [...HABIT_QUERY_KEYS.details(), id] as const,
  logs: (id: string, params?: Record<string, any>) =>
    [...HABIT_QUERY_KEYS.all, "logs", id, params || {}] as const,
  stats: (id: string) => [...HABIT_QUERY_KEYS.all, "stats", id] as const,
  summary: () => [...HABIT_QUERY_KEYS.all, "summary"] as const,
};

export function useHabits(params: {
  category?: string;
  archived?: "true" | "false" | "all";
  search?: string;
  date?: string;
} = {}) {
  const cacheKey = stableClientKey("habits:list", params);
  return useQuery<IHabitWithStatus[], Error>({
    queryKey: HABIT_QUERY_KEYS.list(params),
    initialData: () => readClientSnapshot<IHabitWithStatus[]>(cacheKey)?.data,
    queryFn: async () =>
      (await checkAndFetchVersioned("habits", cacheKey, () => HabitApiClient.getHabits(params)))
        .data,
    staleTime: 2000,
  });
}

export function useTodayHabits(date?: string) {
  const cacheKey = stableClientKey("habits:today", { date });
  type TodayHabitsPayload = {
    dateKey: string;
    habits: IHabitWithStatus[];
    totalScheduled: number;
    totalCompleted: number;
    totalPending: number;
    progressPercentage: number;
  };
  return useQuery<TodayHabitsPayload, Error>({
    queryKey: HABIT_QUERY_KEYS.today(date),
    initialData: () => readClientSnapshot<TodayHabitsPayload>(cacheKey)?.data,
    queryFn: async () =>
      (
        await checkAndFetchVersioned("habits", cacheKey, () =>
          HabitApiClient.getTodayHabits(date)
        )
      ).data,
    staleTime: 2000,
  });
}

export function useHabitDetails(id?: string) {
  const cacheKey = `habits:detail:${id || ""}`;
  return useQuery<IHabitWithStatus, Error>({
    queryKey: HABIT_QUERY_KEYS.detail(id || ""),
    initialData: () => (id ? readClientSnapshot<IHabitWithStatus>(cacheKey)?.data : undefined),
    queryFn: async () =>
      (await checkAndFetchVersioned("habits", cacheKey, () => HabitApiClient.getHabitById(id!)))
        .data,
    enabled: !!id,
  });
}

export function useHabitLogs(id?: string, params?: { dateKey?: string; from?: string; to?: string }) {
  return useQuery<IHabitLog[], Error>({
    queryKey: HABIT_QUERY_KEYS.logs(id || "", params),
    queryFn: () => HabitApiClient.getHabitLogs(id!, params),
    enabled: !!id,
  });
}

export function useHabitStats(id?: string) {
  const cacheKey = `habits:stats:${id || ""}`;
  return useQuery<IHabitStats, Error>({
    queryKey: HABIT_QUERY_KEYS.stats(id || ""),
    initialData: () => (id ? readClientSnapshot<IHabitStats>(cacheKey)?.data : undefined),
    queryFn: async () =>
      (await checkAndFetchVersioned("habits", cacheKey, () => HabitApiClient.getHabitStats(id!)))
        .data,
    enabled: !!id,
  });
}

export function useHabitSummary() {
  const cacheKey = "habits:summary";
  return useQuery<IHabitSummary, Error>({
    queryKey: HABIT_QUERY_KEYS.summary(),
    initialData: () => readClientSnapshot<IHabitSummary>(cacheKey)?.data,
    queryFn: async () =>
      (await checkAndFetchVersioned("habits", cacheKey, () => HabitApiClient.getSummary())).data,
    staleTime: 2000,
  });
}
