"use client";

import { useQuery } from "@tanstack/react-query";
import { TaskApiClient, GetTasksResponse } from "../services/task.api";
import { ITask, ITaskSummary } from "@/types";
import {
  checkAndFetchVersioned,
  readClientSnapshot,
  stableClientKey,
} from "@/lib/swr-cache";

export const TASK_QUERY_KEYS = {
  all: ["tasks"] as const,
  lists: () => [...TASK_QUERY_KEYS.all, "list"] as const,
  list: (params: Record<string, any>) => [...TASK_QUERY_KEYS.lists(), params] as const,
  details: () => [...TASK_QUERY_KEYS.all, "detail"] as const,
  detail: (id: string) => [...TASK_QUERY_KEYS.details(), id] as const,
  summary: (timezone: string) => [...TASK_QUERY_KEYS.all, "summary", timezone] as const,
};

export function useTasks(params: Record<string, any> = {}) {
  const cacheKey = stableClientKey("tasks:list", params);
  return useQuery<GetTasksResponse, Error>({
    queryKey: TASK_QUERY_KEYS.list(params),
    initialData: () => readClientSnapshot<GetTasksResponse>(cacheKey)?.data,
    queryFn: async () =>
      (await checkAndFetchVersioned("tasks", cacheKey, () => TaskApiClient.getTasks(params))).data,
    staleTime: 2000,
  });
}

export function useTask(id: string | null) {
  const cacheKey = `tasks:detail:${id || ""}`;
  return useQuery<ITask, Error>({
    queryKey: TASK_QUERY_KEYS.detail(id || ""),
    initialData: () => (id ? readClientSnapshot<ITask>(cacheKey)?.data : undefined),
    queryFn: async () =>
      (await checkAndFetchVersioned("tasks", cacheKey, () => TaskApiClient.getTaskById(id!))).data,
    enabled: !!id,
  });
}

export function useTaskSummary(timezone = "Asia/Kolkata") {
  const cacheKey = stableClientKey("tasks:summary", { timezone });
  return useQuery<ITaskSummary, Error>({
    queryKey: TASK_QUERY_KEYS.summary(timezone),
    initialData: () => readClientSnapshot<ITaskSummary>(cacheKey)?.data,
    queryFn: async () =>
      (
        await checkAndFetchVersioned("tasks", cacheKey, () =>
          TaskApiClient.getTaskSummary(timezone)
        )
      ).data,
    staleTime: 2000,
  });
}
