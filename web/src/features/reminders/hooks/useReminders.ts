"use client";

import { useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ReminderApiClient } from "../services/reminder.api";
import { IReminder } from "@/types";
import { useToast } from "@/components/ui/toast";
import {
  checkAndFetchVersioned,
  invalidateClientCache,
  readClientSnapshot,
} from "@/lib/swr-cache";

export const REMINDER_QUERY_KEYS = {
  all: ["reminders"] as const,
  due: () => [...REMINDER_QUERY_KEYS.all, "due"] as const,
  list: () => [...REMINDER_QUERY_KEYS.all, "list"] as const,
};

export function useReminders() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const handledIds = useRef<Set<string>>(new Set());

  // 1. Due reminders query - polls every 5 minutes (no aggressive background polling)
  const { data: dueReminders = [] } = useQuery<IReminder[], Error>({
    queryKey: REMINDER_QUERY_KEYS.due(),
    queryFn: () => ReminderApiClient.getDueReminders(),
    staleTime: 1000 * 60 * 5,
    refetchInterval: 1000 * 60 * 5, // 5 min polling
    refetchIntervalInBackground: false, // Pauses when tab is hidden
  });

  // 2. Notification center list
  const { data: userReminders = [], isLoading } = useQuery<IReminder[], Error>({
    queryKey: REMINDER_QUERY_KEYS.list(),
    initialData: () => readClientSnapshot<IReminder[]>("reminders:list:30")?.data,
    queryFn: async () =>
      (
        await checkAndFetchVersioned("reminders", "reminders:list:30", () =>
          ReminderApiClient.getUserReminders(30)
        )
      ).data,
    staleTime: 2000,
  });

  // 3. Acknowledge / Deliver mutation
  const acknowledgeMutation = useMutation({
    mutationFn: (id: string) => ReminderApiClient.acknowledgeReminder(id),
    onSuccess: () => {
      invalidateClientCache("reminders");
      queryClient.invalidateQueries({ queryKey: REMINDER_QUERY_KEYS.all });
    },
  });

  // 4. Dismiss mutation
  const dismissMutation = useMutation({
    mutationFn: (id: string) => ReminderApiClient.dismissReminder(id),
    onSuccess: () => {
      invalidateClientCache("reminders");
      queryClient.invalidateQueries({ queryKey: REMINDER_QUERY_KEYS.all });
    },
  });

  // 5. Trigger notifications for due reminders
  const processDueReminders = useCallback(
    async (reminders: IReminder[]) => {
      if (typeof window === "undefined" || reminders.length === 0) return;

      for (const r of reminders) {
        if (handledIds.current.has(r._id)) continue;
        handledIds.current.add(r._id);

        // Acknowledge to update status in DB atomically
        acknowledgeMutation.mutate(r._id);

        const timeMsg =
          r.offsetMinutes === 0
            ? "Event is starting now"
            : `Event starts in ${r.offsetMinutes} minutes`;

        // Browser notification if permitted
        if ("Notification" in window && Notification.permission === "granted") {
          try {
            new Notification(`DayFlow Reminder: ${r.eventTitle}`, {
              body: timeMsg,
              icon: "/icons/icon-192.png?v=5",
            });
          } catch {
            // Fallback to in-app toast
          }
        }

        // Always show in-app toast
        toast({
          title: `Upcoming: ${r.eventTitle}`,
          description: timeMsg,
          type: "info",
        });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [toast]
  );

  useEffect(() => {
    if (dueReminders.length > 0) {
      processDueReminders(dueReminders);
    }
  }, [dueReminders, processDueReminders]);

  const requestNotificationPermission = async (): Promise<boolean> => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return false;
    }
    try {
      const res = await Notification.requestPermission();
      return res === "granted";
    } catch {
      return false;
    }
  };

  const unreadCount = userReminders.filter((r) => r.status === "scheduled").length;

  return {
    reminders: userReminders,
    dueReminders,
    unreadCount,
    isLoading,
    dismissReminder: dismissMutation.mutateAsync,
    isDismissing: dismissMutation.isPending,
    acknowledgeReminder: acknowledgeMutation.mutateAsync,
    requestNotificationPermission,
  };
}
