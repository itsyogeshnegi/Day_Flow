"use client";

import React from "react";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { HabitForm } from "./HabitForm";
import { HabitFormData } from "../schemas/habit.schema";
import { IHabit } from "@/types";
import { useHabitMutations } from "../hooks/useHabitMutations";
import { CreateHabitInput, UpdateHabitInput } from "@/server/validators/habit.validator";

interface HabitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  habitToEdit?: IHabit | null;
}

export function HabitDialog({
  open,
  onOpenChange,
  habitToEdit,
}: HabitDialogProps) {
  const { createHabit, updateHabit, isCreating, isUpdating } = useHabitMutations();

  const handleSubmit = async (formData: HabitFormData) => {
    const schedulePayload = {
      type: formData.scheduleType,
      daysOfWeek: formData.daysOfWeek,
    };

    if (habitToEdit) {
      const payload: UpdateHabitInput = {
        name: formData.name,
        description: formData.description || "",
        category: formData.category,
        icon: formData.icon,
        color: formData.color,
        schedule: schedulePayload,
        startDateKey: formData.startDate,
        endDateKey: formData.endDate && formData.endDate.trim() !== "" ? formData.endDate : null,
        reminderEnabled: formData.reminderEnabled,
        reminderTimeLocal: formData.reminderEnabled ? formData.reminderTime || "09:00" : null,
      };

      await updateHabit({ id: habitToEdit._id, input: payload });
    } else {
      const payload: CreateHabitInput = {
        name: formData.name,
        description: formData.description || "",
        category: formData.category,
        icon: formData.icon,
        color: formData.color,
        schedule: schedulePayload,
        startDateKey: formData.startDate,
        endDateKey: formData.endDate && formData.endDate.trim() !== "" ? formData.endDate : null,
        reminderEnabled: formData.reminderEnabled,
        reminderTimeLocal: formData.reminderEnabled ? formData.reminderTime || "09:00" : null,
      };

      await createHabit(payload);
    }

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-4xl">
      <div className="overflow-x-hidden">
        <DialogHeader>
          <DialogTitle>
            {habitToEdit ? "Edit Habit" : "Establish New Habit"}
          </DialogTitle>
          <DialogDescription>
            {habitToEdit
              ? "Update discipline schedules, reminder alerts and category tags."
              : "Set up a daily or recurring routine with compounding streak counters."}
          </DialogDescription>
        </DialogHeader>

        <HabitForm
          initialData={habitToEdit}
          onSubmit={handleSubmit}
          onCancel={() => onOpenChange(false)}
          isLoading={isCreating || isUpdating}
        />
      </div>
    </Dialog>
  );
}
