"use client";

import React from "react";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { TaskForm } from "./TaskForm";
import { TaskFormData } from "../schemas/task.schema";
import { ITask } from "@/types";
import { useTaskMutations } from "../hooks/useTaskMutations";
import { CreateTaskInput, UpdateTaskInput } from "@/server/validators/task.validator";

interface TaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskToEdit?: ITask | null;
}

export function TaskDialog({
  open,
  onOpenChange,
  taskToEdit,
}: TaskDialogProps) {
  const { createTask, updateTask, isCreating, isUpdating } = useTaskMutations();

  const handleSubmit = async (formData: TaskFormData) => {
    // Construct dueAt and dueDateKey
    let dueAt: string | null = null;
    let dueDateKey: string | null = formData.dueDate || null;

    if (formData.dueDate) {
      if (formData.dueTime) {
        dueAt = new Date(`${formData.dueDate}T${formData.dueTime}:00`).toISOString();
      } else {
        dueAt = new Date(`${formData.dueDate}T12:00:00`).toISOString();
      }
    }

    const payload: CreateTaskInput = {
      title: formData.title,
      description: formData.description || "",
      priority: formData.priority,
      status: formData.status,
      category: formData.category,
      tags: formData.tags || [],
      dueDateKey,
      dueAt,
      scheduledStartAt: formData.scheduledStartAt ? new Date(formData.scheduledStartAt).toISOString() : null,
      scheduledEndAt: formData.scheduledEndAt ? new Date(formData.scheduledEndAt).toISOString() : null,
      subtasks: (formData.subtasks || []).map((s) => ({
        _id: s._id,
        title: s.title,
        isCompleted: s.isCompleted,
      })),
    };

    if (taskToEdit) {
      await updateTask({
        taskId: taskToEdit._id,
        input: payload as UpdateTaskInput,
      });
    } else {
      await createTask(payload);
    }

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-5xl">
      <div className="overflow-x-hidden">
        <DialogHeader className="mb-3">
          <DialogTitle>
            {taskToEdit ? "Edit Task" : "Create New Task"}
          </DialogTitle>
          <DialogDescription>
            {taskToEdit
              ? "Update details, priorities, subtasks and scheduled deadlines."
              : "Add a new task to your DayFlow workspace with priorities and deadlines."}
          </DialogDescription>
        </DialogHeader>

        <TaskForm
          initialData={taskToEdit}
          onSubmit={handleSubmit}
          onCancel={() => onOpenChange(false)}
          isLoading={isCreating || isUpdating}
        />
      </div>
    </Dialog>
  );
}
