"use client";

import React from "react";
import { cn, formatDate } from "@/lib/utils";
import { ITask } from "@/types";
import { Badge } from "@/components/ui/badge";
import {
  Clock,
  MoreVertical,
  Edit3,
  Trash2,
  CheckCircle2,
  Circle,
  ListTree,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import { Dropdown, DropdownItem, DropdownSeparator } from "@/components/ui/dropdown";
import { useTaskMutations } from "../hooks/useTaskMutations";

interface TaskCardProps {
  task: ITask;
  onEdit: (task: ITask) => void;
  onDelete: (task: ITask) => void;
  todayKey?: string;
}

export function TaskCard({
  task,
  onEdit,
  onDelete,
  todayKey = new Date().toISOString().split("T")[0],
}: TaskCardProps) {
  const { updateTask, completeTask, reopenTask } = useTaskMutations();
  const [nowMs] = React.useState(() => Date.now());

  const isCompleted = task.status === "completed";
  const isOverdue =
    !isCompleted &&
    task.status !== "cancelled" &&
    ((task.dueDateKey && task.dueDateKey < todayKey) ||
      (task.dueAt && new Date(task.dueAt).getTime() < nowMs));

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

  const handleStatusChange = async (newStatus: "todo" | "in_progress" | "completed") => {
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

  return (
    <div
      className={cn(
        "group relative rounded-xl border border-border/70 bg-card p-3.5 shadow-sm hover:shadow-md hover:border-border transition-all flex flex-col gap-2.5",
        isCompleted && "opacity-80 bg-muted/20"
      )}
    >
      {/* Header: Priority & Category & Menu */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Badge variant={priorityVariant} className="text-[10px] uppercase font-semibold">
            {task.priority}
          </Badge>
          <span className="text-[10px] font-semibold text-muted-foreground uppercase bg-muted/70 px-1.5 py-0.5 rounded">
            {task.category}
          </span>
        </div>

        <Dropdown
          align="right"
          trigger={
            <button
              type="button"
              className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              aria-label="Card actions"
            >
              <MoreVertical className="h-3.5 w-3.5" />
            </button>
          }
        >
          <DropdownItem onClick={() => onEdit(task)}>
            <Edit3 className="h-4 w-4 mr-2" />
            Edit Task
          </DropdownItem>

          <DropdownSeparator />

          {task.status !== "todo" && (
            <DropdownItem onClick={() => handleStatusChange("todo")}>
              Move to Todo
            </DropdownItem>
          )}
          {task.status !== "in_progress" && (
            <DropdownItem onClick={() => handleStatusChange("in_progress")}>
              Move to In Progress
            </DropdownItem>
          )}
          {task.status !== "completed" && (
            <DropdownItem onClick={() => handleStatusChange("completed")}>
              Move to Completed
            </DropdownItem>
          )}

          <DropdownSeparator />

          <DropdownItem
            onClick={() => onDelete(task)}
            className="text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </DropdownItem>
        </Dropdown>
      </div>

      {/* Title */}
      <h4
        onClick={() => onEdit(task)}
        className={cn(
          "text-xs font-semibold text-foreground line-clamp-2 cursor-pointer hover:text-primary transition-colors",
          isCompleted && "line-through text-muted-foreground"
        )}
      >
        {task.title}
      </h4>

      {/* Description */}
      {task.description && (
        <p className="text-[11px] text-muted-foreground line-clamp-2">
          {task.description}
        </p>
      )}

      {/* Subtasks Progress */}
      {totalSubtasks > 0 && (
        <div className="space-y-1 pt-1">
          <div className="flex items-center justify-between text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1 font-medium">
              <ListTree className="h-3 w-3" />
              Subtasks
            </span>
            <span>
              {completedSubtasks}/{totalSubtasks}
            </span>
          </div>
          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all rounded-full"
              style={{
                width: `${Math.round((completedSubtasks / totalSubtasks) * 100)}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Footer: Due date & Quick status advance */}
      <div className="flex items-center justify-between pt-2 border-t border-border/50 text-[11px]">
        {(task.dueAt || task.dueDateKey) ? (
          <span
            className={cn(
              "inline-flex items-center gap-1 font-medium",
              isOverdue
                ? "text-destructive font-semibold"
                : task.dueDateKey === todayKey
                ? "text-amber-600 dark:text-amber-400 font-semibold"
                : "text-muted-foreground"
            )}
          >
            {isOverdue ? (
              <AlertCircle className="h-3 w-3" />
            ) : (
              <Clock className="h-3 w-3" />
            )}
            {formatDate(task.dueAt || task.dueDateKey!)}
          </span>
        ) : (
          <span />
        )}

        {/* Quick status cycle button */}
        {task.status === "todo" && (
          <button
            type="button"
            onClick={() => handleStatusChange("in_progress")}
            className="inline-flex items-center gap-1 text-[10px] font-semibold text-primary hover:underline"
          >
            Start
            <ArrowRight className="h-3 w-3" />
          </button>
        )}
        {task.status === "in_progress" && (
          <button
            type="button"
            onClick={() => handleStatusChange("completed")}
            className="inline-flex items-center gap-1 text-[10px] font-semibold text-success hover:underline"
          >
            Complete
            <CheckCircle2 className="h-3 w-3" />
          </button>
        )}
        {task.status === "completed" && (
          <button
            type="button"
            onClick={() => handleStatusChange("todo")}
            className="text-[10px] font-semibold text-muted-foreground hover:text-foreground"
          >
            Reopen
          </button>
        )}
      </div>
    </div>
  );
}
