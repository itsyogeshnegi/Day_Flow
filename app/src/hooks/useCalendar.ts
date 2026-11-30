import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClient } from "@/services/api/client";
import { IEvent, ICalendarItem } from "@/types";

export const CALENDAR_QUERY_KEYS = {
  all: ["calendar"] as const,
  feed: (params?: Record<string, any>) => [...CALENDAR_QUERY_KEYS.all, "feed", params] as const,
  events: () => [...CALENDAR_QUERY_KEYS.all, "events"] as const,
};

export function useCalendarFeed(params?: {
  from?: string;
  to?: string;
  includeTasks?: boolean;
  includeEvents?: boolean;
}) {
  return useQuery({
    queryKey: CALENDAR_QUERY_KEYS.feed(params),
    queryFn: async () => {
      const res = await ApiClient.get<{ success: boolean; data: ICalendarItem[] }>(
        "/calendar",
        params
      );
      return res.data || [];
    },
  });
}

export function useEvents() {
  return useQuery({
    queryKey: CALENDAR_QUERY_KEYS.events(),
    queryFn: async () => {
      const res = await ApiClient.get<{ success: boolean; data: IEvent[] }>("/events");
      return res.data || [];
    },
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      title: string;
      description?: string;
      startAt: string;
      endAt: string;
      allDay?: boolean;
      color?: string;
      category?: string;
      reminderOffsetsMinutes?: number[];
    }) => {
      const res = await ApiClient.post<{ success: boolean; data: IEvent }>("/events", payload);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CALENDAR_QUERY_KEYS.all });
    },
  });
}

export function useDeleteEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await ApiClient.delete(`/events/${id}`);
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CALENDAR_QUERY_KEYS.all });
    },
  });
}
