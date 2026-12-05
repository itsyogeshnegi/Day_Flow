"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarApiClient } from "../services/calendar.api";
import { ICalendarEntry } from "@/types";
import {
  checkAndFetchVersioned,
  readClientSnapshot,
  stableClientKey,
} from "@/lib/swr-cache";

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
  const cacheKey = stableClientKey("calendar:feed", params);
  const enabled = !!params.from && !!params.to;
  return useQuery<ICalendarEntry[], Error>({
    queryKey: CALENDAR_QUERY_KEYS.feed(params),
    initialData: () => (enabled ? readClientSnapshot<ICalendarEntry[]>(cacheKey)?.data : undefined),
    queryFn: async () =>
      (
        await checkAndFetchVersioned("calendar", cacheKey, () =>
          CalendarApiClient.getCalendarFeed(params)
        )
      ).data,
    enabled,
    staleTime: 2000,
  });
}
