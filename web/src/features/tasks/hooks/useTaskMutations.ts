"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { TaskApiClient } from "../services/task.api";
import { TASK_QUERY_KEYS } from "./useTasks";
import { CreateTaskInput, UpdateTaskInput, SubtaskUpdateInput } from "@/server/validators/task.validator";
import { useToast } from "@/components/ui/toast";
import { invalidateClientCache } from "@/lib/swr-cache";

export function useTaskMutations() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const invalidateTaskQueries = () => {
    invalidateClientCache("tasks");
    queryClient.invalidateQueries({ queryKey: TASK_QUERY_KEYS.all });
    queryClient.invalidateQueries({ queryKey: ["today"] });
    queryClient.invalidateQueries({ queryKey: ["analytics"] });
    queryClient.invalidateQueries({ queryKey: ["calendar"] });
    queryClient.invalidateQueries({ queryKey: ["reminders"] });
  };

  const createMutation = useMutation({
    mutationFn: (input: CreateTaskInput) => TaskApiClient.createTask(input),
    onSuccess: (data) => {
      invalidateTaskQueries();
      toast({
        title: "Task Created",
        description: `"${data.title}" was added successfully.`,
        type: "success",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to create task",
        description: err.message || "An error occurred while creating the task.",
        type: "error",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ taskId, input }: { taskId: string; input: UpdateTaskInput }) =>
      TaskApiClient.updateTask(taskId, input),
    onSuccess: (data) => {
      invalidateTaskQueries();
      toast({
        title: "Task Updated",
        description: `"${data.title}" was updated.`,
        type: "success",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to update task",
        description: err.message || "An error occurred while updating the task.",
        type: "error",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (taskId: string) => TaskApiClient.deleteTask(taskId),
    onSuccess: () => {
      invalidateTaskQueries();
      toast({
        title: "Task Deleted",
        description: "The task was permanently deleted.",
        type: "info",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to delete task",
        description: err.message || "An error occurred while deleting the task.",
        type: "error",
      });
    },
  });

  const completeMutation = useMutation({
    mutationFn: (taskId: string) => TaskApiClient.completeTask(taskId),
    onSuccess: (data) => {
      invalidateTaskQueries();
      toast({
        title: "Task Completed",
        description: `"${data.title}" marked as complete.`,
        type: "success",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to complete task",
        description: err.message || "An error occurred.",
        type: "error",
      });
    },
  });

  const reopenMutation = useMutation({
    mutationFn: (taskId: string) => TaskApiClient.reopenTask(taskId),
    onSuccess: (data) => {
      invalidateTaskQueries();
      toast({
        title: "Task Reopened",
        description: `"${data.title}" moved back to Todo.`,
        type: "info",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to reopen task",
        description: err.message || "An error occurred.",
        type: "error",
      });
    },
  });

  const updateSubtaskMutation = useMutation({
    mutationFn: ({
      taskId,
      subtaskId,
      input,
    }: {
      taskId: string;
      subtaskId: string;
      input: SubtaskUpdateInput;
    }) => TaskApiClient.updateSubtask(taskId, subtaskId, input),
    onSuccess: () => {
      invalidateTaskQueries();
    },
    onError: (err: any) => {
      toast({
        title: "Failed to update subtask",
        description: err.message || "An error occurred.",
        type: "error",
      });
    },
  });

  return {
    createTask: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateTask: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteTask: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
    completeTask: completeMutation.mutateAsync,
    isCompleting: completeMutation.isPending,
    reopenTask: reopenMutation.mutateAsync,
    isReopening: reopenMutation.isPending,
    updateSubtask: updateSubtaskMutation.mutateAsync,
    isUpdatingSubtask: updateSubtaskMutation.isPending,
  };
}
