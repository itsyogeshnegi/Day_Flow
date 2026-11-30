"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarApiClient } from "../services/calendar.api";
import { ICalendarEntry } from "@/types";

export const CALENDAR_QUERY_KEYS = {
  all: ["calendar"] as const,
  feed: (params: Record<string, any>) => [...CALENDAR_QUERY_KEYS.all, "feed", params] as const,
  events: () => ["events"] as const,
  event: (id: string) => [...CALENDAR_QUERY_KEYS.events(), id] as const,
};

export function useCalendar(params: {
  from: string;
  to: string;
  timezone?: string;
  includeTasks?: boolean;
  includeEvents?: boolean;
  category?: string;
}) {
  return useQuery<ICalendarEntry[], Error>({
    queryKey: CALENDAR_QUERY_KEYS.feed(params),
    queryFn: () => CalendarApiClient.getCalendarFeed(params),
    enabled: !!params.from && !!params.to,
    staleTime: 1000 * 30, // 30s
  });
}
