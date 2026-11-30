import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClient } from "@/services/api/client";
import { ITask, ITaskSummary } from "@/types";

export const TASK_QUERY_KEYS = {
  all: ["tasks"] as const,
  list: (filters?: Record<string, any>) => [...TASK_QUERY_KEYS.all, "list", filters] as const,
  summary: () => [...TASK_QUERY_KEYS.all, "summary"] as const,
};

export function useTasks(filters?: {
  status?: string;
  priority?: string;
  category?: string;
  dueToday?: boolean;
  dueDateKey?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: TASK_QUERY_KEYS.list(filters),
    queryFn: async () => {
      const res = await ApiClient.get<{ success: boolean; data: ITask[] }>("/tasks", filters);
      return res.data || [];
    },
  });
}

export function useTaskSummary() {
  return useQuery({
    queryKey: TASK_QUERY_KEYS.summary(),
    queryFn: async () => {
      const res = await ApiClient.get<{ success: boolean; data: ITaskSummary }>("/tasks/summary");
      return res.data;
    },
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      title: string;
      description?: string;
      priority?: string;
      category?: string;
      dueDateKey?: string | null;
      subtasks?: { title: string }[];
    }) => {
      const res = await ApiClient.post<{ success: boolean; data: ITask }>("/tasks", payload);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: TASK_QUERY_KEYS.all });
    },
  });
}

export function useToggleTaskComplete() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, isCompleted }: { id: string; isCompleted: boolean }) => {
      const endpoint = isCompleted ? `/tasks/${id}/reopen` : `/tasks/${id}/complete`;
      const res = await ApiClient.post<{ success: boolean; data: ITask }>(endpoint);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: TASK_QUERY_KEYS.all });
    },
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await ApiClient.delete(`/tasks/${id}`);
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: TASK_QUERY_KEYS.all });
    },
  });
}

export function useToggleSubtask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      taskId,
      subtaskId,
      isCompleted,
    }: {
      taskId: string;
      subtaskId: string;
      isCompleted: boolean;
    }) => {
      const res = await ApiClient.patch<{ success: boolean; data: ITask }>(
        `/tasks/${taskId}/subtasks/${subtaskId}`,
        { isCompleted }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: TASK_QUERY_KEYS.all });
    },
  });
}
