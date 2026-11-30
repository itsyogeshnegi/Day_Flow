"use client";

import { useQuery } from "@tanstack/react-query";
import { TaskApiClient, GetTasksResponse } from "../services/task.api";
import { ITask, ITaskSummary } from "@/types";

export const TASK_QUERY_KEYS = {
  all: ["tasks"] as const,
  lists: () => [...TASK_QUERY_KEYS.all, "list"] as const,
  list: (params: Record<string, any>) => [...TASK_QUERY_KEYS.lists(), params] as const,
  details: () => [...TASK_QUERY_KEYS.all, "detail"] as const,
  detail: (id: string) => [...TASK_QUERY_KEYS.details(), id] as const,
  summary: (timezone: string) => [...TASK_QUERY_KEYS.all, "summary", timezone] as const,
};

export function useTasks(params: Record<string, any> = {}) {
  return useQuery<GetTasksResponse, Error>({
    queryKey: TASK_QUERY_KEYS.list(params),
    queryFn: () => TaskApiClient.getTasks(params),
    staleTime: 1000 * 30, // 30 seconds
  });
}

export function useTask(id: string | null) {
  return useQuery<ITask, Error>({
    queryKey: TASK_QUERY_KEYS.detail(id || ""),
    queryFn: () => TaskApiClient.getTaskById(id!),
    enabled: !!id,
  });
}

export function useTaskSummary(timezone = "Asia/Kolkata") {
  return useQuery<ITaskSummary, Error>({
    queryKey: TASK_QUERY_KEYS.summary(timezone),
    queryFn: () => TaskApiClient.getTaskSummary(timezone),
    staleTime: 1000 * 30, // 30 seconds
  });
}
