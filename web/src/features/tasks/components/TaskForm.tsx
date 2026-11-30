"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { taskFormSchema, TaskFormData } from "../schemas/task.schema";
import { ITask } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Plus, X, Trash2, CheckCircle2, Circle } from "lucide-react";

interface TaskFormProps {
  initialData?: ITask | null;
  onSubmit: (data: TaskFormData) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

function getLocalTodayKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function TaskForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
}: TaskFormProps) {
  // Extract initial due date and time if present; default new tasks to today so they appear on /today
  const defaultDueDate = initialData
    ? initialData.dueDateKey
      ? initialData.dueDateKey
      : initialData.dueAt
      ? initialData.dueAt.split("T")[0]
      : ""
    : getLocalTodayKey();

  const defaultDueTime = initialData?.dueAt && initialData.dueAt.includes("T")
    ? initialData.dueAt.split("T")[1].slice(0, 5)
    : "";

  const defaultStart = initialData?.scheduledStartAt
    ? initialData.scheduledStartAt.slice(0, 16)
    : "";

  const defaultEnd = initialData?.scheduledEndAt
    ? initialData.scheduledEndAt.slice(0, 16)
    : "";

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<TaskFormData>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: initialData?.title || "",
      description: initialData?.description || "",
      priority: initialData?.priority || "medium",
      status: (initialData?.status === "pending" ? "todo" : initialData?.status) || "todo",
      category: initialData?.category || "work",
      tags: initialData?.tags || [],
      dueDate: defaultDueDate,
      dueTime: defaultDueTime,
      scheduledStartAt: defaultStart,
      scheduledEndAt: defaultEnd,
      subtasks: initialData?.subtasks || [],
    },
  });

  const subtasks = watch("subtasks") || [];
  const tags = watch("tags") || [];

  // Tag input state
  const [tagInput, setTagInput] = useState("");
  // Subtask input state
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");

  const handleAddTag = () => {
    const trimmed = tagInput.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "");
    if (trimmed && !tags.includes(trimmed) && tags.length < 20) {
      setValue("tags", [...tags, trimmed]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setValue(
      "tags",
      tags.filter((t) => t !== tagToRemove)
    );
  };

  const handleAddSubtask = () => {
    const trimmed = newSubtaskTitle.trim();
    if (trimmed && subtasks.length < 50) {
      setValue("subtasks", [
        ...subtasks,
        {
          _id: `sub_${Date.now()}`,
          title: trimmed,
          isCompleted: false,
        },
      ]);
      setNewSubtaskTitle("");
    }
  };

  const handleToggleSubtask = (index: number) => {
    const updated = [...subtasks];
    updated[index].isCompleted = !updated[index].isCompleted;
    setValue("subtasks", updated);
  };

  const handleRemoveSubtask = (index: number) => {
    setValue(
      "subtasks",
      subtasks.filter((_, i) => i !== index)
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      {/* Row 1: Title, Priority & Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="space-y-1 sm:col-span-2 min-w-0">
          <label className="text-xs font-semibold text-foreground">
            Task Title <span className="text-destructive">*</span>
          </label>
          <Input
            {...register("title")}
            placeholder="e.g. Design distributed message broker topology"
            disabled={isLoading}
            autoFocus
          />
          {errors.title && (
            <p className="text-[11px] text-destructive font-medium">
              {errors.title.message}
            </p>
          )}
        </div>

        <div className="space-y-1 min-w-0">
          <label className="text-xs font-semibold text-foreground">
            Priority
          </label>
          <Select {...register("priority")} disabled={isLoading}>
            <option value="urgent">🔴 Urgent</option>
            <option value="high">🟠 High</option>
            <option value="medium">🟡 Medium</option>
            <option value="low">🟢 Low</option>
          </Select>
        </div>

        <div className="space-y-1 min-w-0">
          <label className="text-xs font-semibold text-foreground">
            Status
          </label>
          <Select {...register("status")} disabled={isLoading}>
            <option value="todo">Todo</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        </div>
      </div>

      {/* Row 2: Description & Category */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 items-start">
        <div className="space-y-1 lg:col-span-3 min-w-0">
          <label className="text-xs font-semibold text-foreground">
            Description
          </label>
          <Textarea
            {...register("description")}
            placeholder="Add context, acceptance criteria, or relevant technical links..."
            rows={2}
            disabled={isLoading}
          />
          {errors.description && (
            <p className="text-[11px] text-destructive font-medium">
              {errors.description.message}
            </p>
          )}
        </div>

        <div className="space-y-1 min-w-0">
          <label className="text-xs font-semibold text-foreground">
            Category
          </label>
          <Select {...register("category")} disabled={isLoading}>
            <option value="work">Work</option>
            <option value="personal">Personal</option>
            <option value="study">Study</option>
            <option value="health">Health</option>
            <option value="finance">Finance</option>
            <option value="other">Other</option>
          </Select>
        </div>
      </div>

      {/* Row 3: Due Date, Due Time, Scheduled Start & End */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="space-y-1 min-w-0">
          <label className="text-xs font-semibold text-foreground">
            Due Date
          </label>
          <Input
            type="date"
            {...register("dueDate")}
            disabled={isLoading}
          />
        </div>
        <div className="space-y-1 min-w-0">
          <label className="text-xs font-semibold text-foreground">
            Due Time (optional)
          </label>
          <Input
            type="time"
            {...register("dueTime")}
            disabled={isLoading}
          />
        </div>
        <div className="space-y-1 min-w-0">
          <label className="text-xs font-semibold text-foreground">
            Scheduled Start
          </label>
          <Input
            type="datetime-local"
            {...register("scheduledStartAt")}
            disabled={isLoading}
          />
        </div>
        <div className="space-y-1 min-w-0">
          <label className="text-xs font-semibold text-foreground">
            Scheduled End
          </label>
          <Input
            type="datetime-local"
            {...register("scheduledEndAt")}
            disabled={isLoading}
          />
          {errors.scheduledEndAt && (
            <p className="text-[11px] text-destructive font-medium">
              {errors.scheduledEndAt.message}
            </p>
          )}
        </div>
      </div>

      {/* Row 4: Tags & Subtasks Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1 border-t border-border/50">
        {/* Tags */}
        <div className="space-y-1.5 min-w-0">
          <label className="text-xs font-semibold text-foreground">
            Tags
          </label>
          <div className="flex gap-2">
            <Input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
              placeholder="Add a tag and press Enter or Add"
              disabled={isLoading}
              className="h-8 text-xs"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddTag}
              disabled={!tagInput.trim() || isLoading}
              className="h-8 text-xs shrink-0"
            >
              Add
            </Button>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-muted text-muted-foreground border border-border/60"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="hover:text-destructive text-muted-foreground/80 transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Subtasks */}
        <div className="space-y-1.5 min-w-0">
          <label className="text-xs font-semibold text-foreground flex items-center justify-between">
            <span>Subtasks ({subtasks.filter((s) => s.isCompleted).length}/{subtasks.length})</span>
            <span className="text-[11px] font-normal text-muted-foreground">
              Break down complex work
            </span>
          </label>

          {/* Add Subtask Input */}
          <div className="flex gap-2">
            <Input
              value={newSubtaskTitle}
              onChange={(e) => setNewSubtaskTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddSubtask();
                }
              }}
              placeholder="Add subtask title..."
              disabled={isLoading}
              className="text-xs h-8"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddSubtask}
              disabled={!newSubtaskTitle.trim() || isLoading}
              className="h-8 text-xs shrink-0"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add Subtask
            </Button>
          </div>

          {/* Existing Subtasks */}
          {subtasks.length > 0 && (
            <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
              {subtasks.map((sub, idx) => (
                <div
                  key={sub._id || idx}
                  className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md bg-muted/40 border border-border/50 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleSubtask(idx)}
                    className="flex items-center gap-2 text-left flex-1 min-w-0"
                  >
                    {sub.isCompleted ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    )}
                    <span
                      className={`truncate ${
                        sub.isCompleted
                          ? "line-through text-muted-foreground"
                          : "text-foreground"
                      }`}
                    >
                      {sub.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveSubtask(idx)}
                    className="text-muted-foreground hover:text-destructive transition-colors p-0.5 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border/50">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isLoading}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading
            ? "Saving..."
            : initialData
            ? "Save Changes"
            : "Create Task"}
        </Button>
      </div>
    </form>
  );
}
