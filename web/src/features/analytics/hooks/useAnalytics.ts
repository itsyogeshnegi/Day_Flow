import { useQuery, useMutation } from "@tanstack/react-query";
import { AnalyticsApi, AnalyticsFilterParams } from "../services/analytics.api";
import { AnalyticsExportType } from "../types/analytics.types";
import {
  checkAndFetchVersioned,
  readClientSnapshot,
  stableClientKey,
} from "@/lib/swr-cache";

export const ANALYTICS_QUERY_KEYS = {
  all: ["analytics"] as const,
  summary: (params?: AnalyticsFilterParams) => [...ANALYTICS_QUERY_KEYS.all, "summary", params] as const,
  tasks: (params?: AnalyticsFilterParams) => [...ANALYTICS_QUERY_KEYS.all, "tasks", params] as const,
  habits: (params?: AnalyticsFilterParams) => [...ANALYTICS_QUERY_KEYS.all, "habits", params] as const,
  focus: (params?: AnalyticsFilterParams) => [...ANALYTICS_QUERY_KEYS.all, "focus", params] as const,
  trends: (params?: AnalyticsFilterParams) => [...ANALYTICS_QUERY_KEYS.all, "trends", params] as const,
  comparison: (params?: AnalyticsFilterParams) => [...ANALYTICS_QUERY_KEYS.all, "comparison", params] as const,
  reports: (params?: AnalyticsFilterParams) => [...ANALYTICS_QUERY_KEYS.all, "reports", params] as const,
};

export function useAnalyticsSummary(params?: AnalyticsFilterParams) {
  const cacheKey = stableClientKey("analytics:summary", params as Record<string, unknown>);
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.summary(params),
    initialData: () => readClientSnapshot<Awaited<ReturnType<typeof AnalyticsApi.getSummary>>>(cacheKey)?.data,
    queryFn: async () =>
      (await checkAndFetchVersioned("analytics", cacheKey, () => AnalyticsApi.getSummary(params)))
        .data,
    staleTime: 2000,
  });
}

export function useTaskAnalytics(params?: AnalyticsFilterParams) {
  const cacheKey = stableClientKey("analytics:tasks", params as Record<string, unknown>);
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.tasks(params),
    initialData: () => readClientSnapshot<Awaited<ReturnType<typeof AnalyticsApi.getTasks>>>(cacheKey)?.data,
    queryFn: async () =>
      (await checkAndFetchVersioned("analytics", cacheKey, () => AnalyticsApi.getTasks(params)))
        .data,
    staleTime: 2000,
  });
}

export function useHabitAnalytics(params?: AnalyticsFilterParams) {
  const cacheKey = stableClientKey("analytics:habits", params as Record<string, unknown>);
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.habits(params),
    initialData: () => readClientSnapshot<Awaited<ReturnType<typeof AnalyticsApi.getHabits>>>(cacheKey)?.data,
    queryFn: async () =>
      (await checkAndFetchVersioned("analytics", cacheKey, () => AnalyticsApi.getHabits(params)))
        .data,
    staleTime: 2000,
  });
}

export function useFocusAnalytics(params?: AnalyticsFilterParams) {
  const cacheKey = stableClientKey("analytics:focus", params as Record<string, unknown>);
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.focus(params),
    initialData: () => readClientSnapshot<Awaited<ReturnType<typeof AnalyticsApi.getFocus>>>(cacheKey)?.data,
    queryFn: async () =>
      (await checkAndFetchVersioned("analytics", cacheKey, () => AnalyticsApi.getFocus(params)))
        .data,
    staleTime: 2000,
  });
}

export function useProductivityTrends(params?: AnalyticsFilterParams) {
  const cacheKey = stableClientKey("analytics:trends", params as Record<string, unknown>);
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.trends(params),
    initialData: () => readClientSnapshot<Awaited<ReturnType<typeof AnalyticsApi.getTrends>>>(cacheKey)?.data,
    queryFn: async () =>
      (await checkAndFetchVersioned("analytics", cacheKey, () => AnalyticsApi.getTrends(params)))
        .data,
    staleTime: 2000,
  });
}

export function usePeriodComparison(params?: AnalyticsFilterParams) {
  const cacheKey = stableClientKey("analytics:comparison", params as Record<string, unknown>);
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.comparison(params),
    initialData: () => readClientSnapshot<Awaited<ReturnType<typeof AnalyticsApi.getComparison>>>(cacheKey)?.data,
    queryFn: async () =>
      (
        await checkAndFetchVersioned("analytics", cacheKey, () =>
          AnalyticsApi.getComparison(params)
        )
      ).data,
    staleTime: 2000,
  });
}

export function useAnalyticsReports(
  params?: AnalyticsFilterParams,
  enabled = true
) {
  const cacheKey = stableClientKey("analytics:reports", params as Record<string, unknown>);
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.reports(params),
    initialData: () =>
      enabled
        ? readClientSnapshot<Awaited<ReturnType<typeof AnalyticsApi.getReports>>>(cacheKey)?.data
        : undefined,
    queryFn: async () =>
      (await checkAndFetchVersioned("analytics", cacheKey, () => AnalyticsApi.getReports(params)))
        .data,
    staleTime: 2000,
    enabled,
  });
}

export function useExportAnalyticsCsv() {
  return useMutation({
    mutationFn: ({
      type,
      params,
    }: {
      type: AnalyticsExportType;
      params?: AnalyticsFilterParams;
    }) => AnalyticsApi.downloadCsv(type, params),
  });
}
