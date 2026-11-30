"use client";

import React from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ITask } from "@/types";
import { useTaskMutations } from "../hooks/useTaskMutations";

interface TaskDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: ITask | null;
}

export function TaskDeleteDialog({
  open,
  onOpenChange,
  task,
}: TaskDeleteDialogProps) {
  const { deleteTask, isDeleting } = useTaskMutations();

  const handleConfirm = async () => {
    if (!task) return;
    await deleteTask(task._id);
    onOpenChange(false);
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Delete Task"
      description={`Are you sure you want to permanently delete "${task?.title}"? This action cannot be undone.`}
      confirmLabel={isDeleting ? "Deleting..." : "Delete Task"}
      variant="destructive"
      onConfirm={handleConfirm}
    />
  );
}
