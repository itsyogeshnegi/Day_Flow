"use client";

import { useQuery } from "@tanstack/react-query";
import { HabitApiClient } from "../services/habit.api";
import {
  IHabitWithStatus,
  IHabitLog,
  IHabitStats,
  IHabitSummary,
} from "@/types";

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
  return useQuery<IHabitWithStatus[], Error>({
    queryKey: HABIT_QUERY_KEYS.list(params),
    queryFn: () => HabitApiClient.getHabits(params),
    staleTime: 1000 * 30, // 30s
  });
}

export function useTodayHabits(date?: string) {
  return useQuery<{
    dateKey: string;
    habits: IHabitWithStatus[];
    totalScheduled: number;
    totalCompleted: number;
    totalPending: number;
    progressPercentage: number;
  }, Error>({
    queryKey: HABIT_QUERY_KEYS.today(date),
    queryFn: () => HabitApiClient.getTodayHabits(date),
    staleTime: 1000 * 20, // 20s
  });
}

export function useHabitDetails(id?: string) {
  return useQuery<IHabitWithStatus, Error>({
    queryKey: HABIT_QUERY_KEYS.detail(id || ""),
    queryFn: () => HabitApiClient.getHabitById(id!),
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
  return useQuery<IHabitStats, Error>({
    queryKey: HABIT_QUERY_KEYS.stats(id || ""),
    queryFn: () => HabitApiClient.getHabitStats(id!),
    enabled: !!id,
  });
}

export function useHabitSummary() {
  return useQuery<IHabitSummary, Error>({
    queryKey: HABIT_QUERY_KEYS.summary(),
    queryFn: () => HabitApiClient.getSummary(),
    staleTime: 1000 * 30,
  });
}
