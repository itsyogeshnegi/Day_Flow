import { useQuery, useMutation } from "@tanstack/react-query";
import { AnalyticsApi, AnalyticsFilterParams } from "../services/analytics.api";
import { AnalyticsExportType } from "../types/analytics.types";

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
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.summary(params),
    queryFn: () => AnalyticsApi.getSummary(params),
    staleTime: 60_000,
  });
}

export function useTaskAnalytics(params?: AnalyticsFilterParams) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.tasks(params),
    queryFn: () => AnalyticsApi.getTasks(params),
    staleTime: 60_000,
  });
}

export function useHabitAnalytics(params?: AnalyticsFilterParams) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.habits(params),
    queryFn: () => AnalyticsApi.getHabits(params),
    staleTime: 60_000,
  });
}

export function useFocusAnalytics(params?: AnalyticsFilterParams) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.focus(params),
    queryFn: () => AnalyticsApi.getFocus(params),
    staleTime: 60_000,
  });
}

export function useProductivityTrends(params?: AnalyticsFilterParams) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.trends(params),
    queryFn: () => AnalyticsApi.getTrends(params),
    staleTime: 60_000,
  });
}

export function usePeriodComparison(params?: AnalyticsFilterParams) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.comparison(params),
    queryFn: () => AnalyticsApi.getComparison(params),
    staleTime: 60_000,
  });
}

export function useAnalyticsReports(
  params?: AnalyticsFilterParams,
  enabled = true
) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.reports(params),
    queryFn: () => AnalyticsApi.getReports(params),
    staleTime: 60_000,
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
