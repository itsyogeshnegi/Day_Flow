"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarApiClient } from "../services/calendar.api";
import { CALENDAR_QUERY_KEYS } from "./useCalendar";
import { REMINDER_QUERY_KEYS } from "@/features/reminders";
import { CreateEventInput, UpdateEventInput } from "@/server/validators/event.validator";
import { useToast } from "@/components/ui/toast";
import { invalidateClientCache } from "@/lib/swr-cache";

export function useEventMutations() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const invalidateCalendarQueries = () => {
    invalidateClientCache("calendar");
    queryClient.invalidateQueries({ queryKey: CALENDAR_QUERY_KEYS.all });
    queryClient.invalidateQueries({ queryKey: CALENDAR_QUERY_KEYS.events() });
    queryClient.invalidateQueries({ queryKey: REMINDER_QUERY_KEYS.all });
    queryClient.invalidateQueries({ queryKey: ["today"] });
    queryClient.invalidateQueries({ queryKey: ["analytics"] });
  };

  const createMutation = useMutation({
    mutationFn: (input: CreateEventInput) => CalendarApiClient.createEvent(input),
    onSuccess: (data) => {
      invalidateCalendarQueries();
      toast({
        title: "Event Scheduled",
        description: `"${data.title}" was added to your calendar.`,
        type: "success",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to schedule event",
        description: err.message || "An error occurred.",
        type: "error",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateEventInput }) =>
      CalendarApiClient.updateEvent(id, input),
    onSuccess: (data) => {
      invalidateCalendarQueries();
      toast({
        title: "Event Updated",
        description: `"${data.title}" was updated.`,
        type: "success",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to update event",
        description: err.message || "An error occurred.",
        type: "error",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => CalendarApiClient.deleteEvent(id),
    onSuccess: () => {
      invalidateCalendarQueries();
      toast({
        title: "Event Deleted",
        description: "The event and its reminders were removed.",
        type: "info",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to delete event",
        description: err.message || "An error occurred.",
        type: "error",
      });
    },
  });

  return {
    createEvent: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateEvent: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteEvent: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
}
