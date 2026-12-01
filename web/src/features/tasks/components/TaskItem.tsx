"use client";

import React from "react";
import { cn, formatDate } from "@/lib/utils";
import { ITask } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Dropdown, DropdownItem, DropdownSeparator } from "@/components/ui/dropdown";
import {
  CheckCircle2,
  Circle,
  Clock,
  MoreVertical,
  Edit3,
  Trash2,
  CheckSquare,
  RotateCcw,
  ListTree,
  AlertCircle,
} from "lucide-react";
import { useTaskMutations } from "../hooks/useTaskMutations";

interface TaskItemProps {
  task: ITask;
  onEdit: (task: ITask) => void;
  onDelete: (task: ITask) => void;
  todayKey?: string;
}

export function TaskItem({
  task,
  onEdit,
  onDelete,
  todayKey = new Date().toISOString().split("T")[0],
}: TaskItemProps) {
  const { completeTask, reopenTask, updateTask, updateSubtask } = useTaskMutations();
  const [nowMs] = React.useState(() => Date.now());

  const isCompleted = task.status === "completed";
  const isOverdue =
    !isCompleted &&
    task.status !== "cancelled" &&
    ((task.dueDateKey && task.dueDateKey < todayKey) ||
      (task.dueAt && new Date(task.dueAt).getTime() < nowMs));

  const handleToggle = async () => {
    if (isCompleted) {
      await reopenTask(task._id);
    } else {
      await completeTask(task._id);
    }
  };

  const handleStatusChange = async (newStatus: "todo" | "in_progress" | "completed" | "cancelled") => {
    if (newStatus === "completed") {
      await completeTask(task._id);
    } else if (isCompleted && newStatus === "todo") {
      await reopenTask(task._id);
    } else {
      await updateTask({
        taskId: task._id,
        input: { status: newStatus },
      });
    }
  };

  const completedSubtasks = (task.subtasks || []).filter((s) => s.isCompleted).length;
  const totalSubtasks = (task.subtasks || []).length;

  const priorityVariant =
    task.priority === "urgent"
      ? "urgent"
      : task.priority === "high"
      ? "warning"
      : task.priority === "medium"
      ? "secondary"
      : "outline";

  return (
    <div
      className={cn(
        "group flex items-center justify-between gap-3 p-3 sm:px-4 rounded-xl border border-border/70 bg-card/60 hover:bg-card hover:border-border transition-all shadow-sm",
        isCompleted && "opacity-75 bg-muted/20"
      )}
    >
      {/* Left: Completion Checkbox & Title */}
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <button
          type="button"
          onClick={handleToggle}
          className="shrink-0 text-muted-foreground hover:text-primary transition-colors focus:outline-none"
          aria-label={isCompleted ? "Reopen task" : "Complete task"}
        >
          {isCompleted ? (
            <CheckCircle2 className="h-5 w-5 text-success fill-success/15" />
          ) : (
            <Circle className="h-5 w-5 text-muted-foreground group-hover:text-foreground" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={cn(
                "text-sm font-medium text-foreground truncate cursor-pointer",
                isCompleted && "line-through text-muted-foreground"
              )}
              onClick={() => onEdit(task)}
            >
              {task.title}
            </span>

            {/* Subtask progress */}
            {totalSubtasks > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded">
                <ListTree className="h-3 w-3" />
                {completedSubtasks}/{totalSubtasks}
              </span>
            )}
          </div>

          {task.description && (
            <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
              {task.description}
            </p>
          )}

          {/* Tags */}
          {task.tags && task.tags.length > 0 && (
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              {task.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-[10px] text-muted-foreground bg-muted/40 px-1.5 py-0.2 rounded"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Badges & Actions */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Category Pill */}
        <span className="hidden md:inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold bg-muted text-muted-foreground uppercase tracking-wider">
          {task.category}
        </span>

        {/* Priority Badge */}
        <Badge variant={priorityVariant} className="text-[10px] uppercase font-semibold">
          {task.priority}
        </Badge>

        {/* Due Date Indicator */}
        {(task.dueAt || task.dueDateKey) && (
          <span
            className={cn(
              "hidden sm:flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded",
              isOverdue
                ? "bg-destructive/15 text-destructive"
                : task.dueDateKey === todayKey
                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                : "text-muted-foreground"
            )}
          >
            {isOverdue ? (
              <AlertCircle className="h-3.5 w-3.5" />
            ) : (
              <Clock className="h-3.5 w-3.5" />
            )}
            {formatDate(task.dueAt || task.dueDateKey!)}
          </span>
        )}

        {/* Actions Dropdown */}
        <Dropdown
          align="right"
          trigger={
            <button
              type="button"
              className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
              aria-label="Task options"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          }
        >
          <DropdownItem onClick={() => onEdit(task)}>
            <Edit3 className="h-4 w-4 mr-2" />
            Edit Task
          </DropdownItem>

          <DropdownItem onClick={handleToggle}>
            {isCompleted ? (
              <>
                <RotateCcw className="h-4 w-4 mr-2 text-amber-500" />
                Reopen Task
              </>
            ) : (
              <>
                <CheckSquare className="h-4 w-4 mr-2 text-success" />
                Mark Completed
              </>
            )}
          </DropdownItem>

          <DropdownSeparator />

          <DropdownItem onClick={() => handleStatusChange("todo")}>
            Set to Todo
          </DropdownItem>
          <DropdownItem onClick={() => handleStatusChange("in_progress")}>
            Set to In Progress
          </DropdownItem>
          <DropdownItem onClick={() => handleStatusChange("cancelled")}>
            Set to Cancelled
          </DropdownItem>

          <DropdownSeparator />

          <DropdownItem
            onClick={() => onDelete(task)}
            className="text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Task
          </DropdownItem>
        </Dropdown>
      </div>
    </div>
  );
}
