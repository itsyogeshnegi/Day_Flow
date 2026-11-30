import { useQuery } from "@tanstack/react-query";
import { ApiClient } from "@/services/api/client";
import { IAnalyticsSummary } from "@/types";

export const ANALYTICS_QUERY_KEYS = {
  all: ["analytics"] as const,
  summary: (period?: string) => [...ANALYTICS_QUERY_KEYS.all, "summary", period] as const,
};

export function useAnalyticsSummary(period: string = "last_7_days") {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.summary(period),
    queryFn: async () => {
      const res = await ApiClient.get<{ success: boolean; data: IAnalyticsSummary }>(
        "/analytics/summary",
        { period }
      );
      return res.data;
    },
  });
}
