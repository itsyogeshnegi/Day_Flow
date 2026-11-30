import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClient } from "@/services/api/client";
import { IHabit, ITodayHabitItem, IHabitLog } from "@/types";

export const HABIT_QUERY_KEYS = {
  all: ["habits"] as const,
  list: () => [...HABIT_QUERY_KEYS.all, "list"] as const,
  today: () => [...HABIT_QUERY_KEYS.all, "today"] as const,
};

export function useHabits() {
  return useQuery({
    queryKey: HABIT_QUERY_KEYS.list(),
    queryFn: async () => {
      const res = await ApiClient.get<{ success: boolean; data: IHabit[] }>("/habits");
      return res.data || [];
    },
  });
}

export function useTodayHabits() {
  return useQuery({
    queryKey: HABIT_QUERY_KEYS.today(),
    queryFn: async () => {
      const res = await ApiClient.get<{ success: boolean; data: ITodayHabitItem[] }>("/habits/today");
      return res.data || [];
    },
  });
}

export function useCreateHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name: string;
      description?: string;
      category?: string;
      frequency: string;
      reminderTimeLocal?: string | null;
      startDateKey?: string;
    }) => {
      const today = new Date().toISOString().split("T")[0];
      const res = await ApiClient.post<{ success: boolean; data: IHabit }>("/habits", {
        startDateKey: today,
        ...payload,
      });
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: HABIT_QUERY_KEYS.all });
    },
  });
}

export function useCheckInHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      habitId,
      dateKey,
      status,
    }: {
      habitId: string;
      dateKey: string;
      status: "completed" | "skipped";
    }) => {
      const res = await ApiClient.post<{ success: boolean; data: IHabitLog }>(
        `/habits/${habitId}/logs`,
        { dateKey, status }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: HABIT_QUERY_KEYS.all });
    },
  });
}

export function useUndoHabitCheckIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      habitId,
      dateKey,
    }: {
      habitId: string;
      dateKey: string;
    }) => {
      await ApiClient.delete(`/habits/${habitId}/logs/${dateKey}`);
      return { habitId, dateKey };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: HABIT_QUERY_KEYS.all });
    },
  });
}

export function useDeleteHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await ApiClient.delete(`/habits/${id}`);
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: HABIT_QUERY_KEYS.all });
    },
  });
}
