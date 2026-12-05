"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { HabitApiClient } from "../services/habit.api";
import { HABIT_QUERY_KEYS } from "./useHabits";
import { REMINDER_QUERY_KEYS } from "@/features/reminders";
import { CreateHabitInput, UpdateHabitInput, LogHabitInput } from "@/server/validators/habit.validator";
import { useToast } from "@/components/ui/toast";
import { invalidateClientCache } from "@/lib/swr-cache";

export function useHabitMutations() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const invalidateHabitQueries = () => {
    invalidateClientCache("habits");
    queryClient.invalidateQueries({ queryKey: HABIT_QUERY_KEYS.all });
    queryClient.invalidateQueries({ queryKey: REMINDER_QUERY_KEYS.all });
    queryClient.invalidateQueries({ queryKey: ["today"] });
    queryClient.invalidateQueries({ queryKey: ["analytics"] });
  };

  const createMutation = useMutation({
    mutationFn: (input: CreateHabitInput) => HabitApiClient.createHabit(input),
    onSuccess: (data) => {
      invalidateHabitQueries();
      toast({
        title: "Habit Created",
        description: `"${data.name}" added to your daily routines.`,
        type: "success",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to create habit",
        description: err.message || "An error occurred.",
        type: "error",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateHabitInput }) =>
      HabitApiClient.updateHabit(id, input),
    onSuccess: (data) => {
      invalidateHabitQueries();
      toast({
        title: "Habit Updated",
        description: `"${data.name}" updated successfully.`,
        type: "success",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to update habit",
        description: err.message || "An error occurred.",
        type: "error",
      });
    },
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => HabitApiClient.archiveHabit(id),
    onSuccess: (data) => {
      invalidateHabitQueries();
      toast({
        title: "Habit Archived",
        description: `"${data.name}" moved to archives. Historical streaks preserved.`,
        type: "info",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to archive habit",
        description: err.message || "An error occurred.",
        type: "error",
      });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: (id: string) => HabitApiClient.restoreHabit(id),
    onSuccess: (data) => {
      invalidateHabitQueries();
      toast({
        title: "Habit Restored",
        description: `"${data.name}" restored to active routines.`,
        type: "success",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to restore habit",
        description: err.message || "An error occurred.",
        type: "error",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => HabitApiClient.deleteHabit(id),
    onSuccess: () => {
      invalidateHabitQueries();
      toast({
        title: "Habit Deleted",
        description: "Habit and its historical logs were permanently removed.",
        type: "info",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to delete habit",
        description: err.message || "An error occurred.",
        type: "error",
      });
    },
  });

  const logMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: LogHabitInput }) =>
      HabitApiClient.logHabit(id, input),
    onSuccess: (data, variables) => {
      invalidateHabitQueries();
      const actionText =
        variables.input.status === "completed"
          ? "marked completed"
          : variables.input.status === "skipped"
          ? "marked skipped"
          : "recorded";

      toast({
        title: variables.input.status === "completed" ? "Habit Completed! 🔥" : "Habit Skipped",
        description: `Daily check-in ${actionText}. Current streak: ${data.stats.currentStreak} days.`,
        type: variables.input.status === "completed" ? "success" : "info",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to record check-in",
        description: err.message || "An error occurred.",
        type: "error",
      });
    },
  });

  const undoMutation = useMutation({
    mutationFn: ({ id, dateKey }: { id: string; dateKey: string }) =>
      HabitApiClient.undoLog(id, dateKey),
    onSuccess: () => {
      invalidateHabitQueries();
      toast({
        title: "Check-in Undone",
        description: "Habit status reset to pending.",
        type: "info",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to undo check-in",
        description: err.message || "An error occurred.",
        type: "error",
      });
    },
  });

  return {
    createHabit: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateHabit: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    archiveHabit: archiveMutation.mutateAsync,
    isArchiving: archiveMutation.isPending,
    restoreHabit: restoreMutation.mutateAsync,
    isRestoring: restoreMutation.isPending,
    deleteHabit: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
    logHabit: logMutation.mutateAsync,
    isLogging: logMutation.isPending,
    undoLog: undoMutation.mutateAsync,
    isUndoing: undoMutation.isPending,
  };
}
