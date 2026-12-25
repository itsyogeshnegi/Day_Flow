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
      const res = await ApiClient.get<{ success: boolean; data: IHabit[] | { habits?: IHabit[] } }>("/habits");
      if (Array.isArray(res.data)) return res.data;
      if (res.data && Array.isArray((res.data as any).habits)) return (res.data as any).habits;
      return [];
    },
  });
}

export function useTodayHabits() {
  return useQuery({
    queryKey: HABIT_QUERY_KEYS.today(),
    queryFn: async () => {
      const res = await ApiClient.get<{
        success: boolean;
        data: ITodayHabitItem[] | { habits?: any[] };
      }>("/habits/today");
      const raw = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.habits)
        ? res.data.habits
        : [];
      // Normalize backend IHabitWithStatus items into ITodayHabitItem shape
      return raw.map((item: any): ITodayHabitItem => {
        if (item?.habit) return item as ITodayHabitItem;
        return {
          habit: item,
          status: item.todayStatus || item.status || "pending",
          streak: item.streakCurrent ?? item.streak ?? 0,
        };
      });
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
