"use client";

import React from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { IHabit } from "@/types";
import { useHabitMutations } from "../hooks/useHabitMutations";

interface HabitDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  habit: IHabit | null;
}

export function HabitDeleteDialog({
  open,
  onOpenChange,
  habit,
}: HabitDeleteDialogProps) {
  const { deleteHabit, isDeleting } = useHabitMutations();

  const handleConfirm = async () => {
    if (!habit) return;
    await deleteHabit(habit._id);
    onOpenChange(false);
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Delete Habit & History"
      description={`Are you sure you want to permanently delete "${habit?.name}"? All historical streak logs and completions will be permanently removed. To retain history, consider Archiving instead.`}
      confirmLabel={isDeleting ? "Deleting..." : "Delete Habit"}
      variant="destructive"
      onConfirm={handleConfirm}
    />
  );
}
