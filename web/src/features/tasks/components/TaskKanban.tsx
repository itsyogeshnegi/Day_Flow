"use client";

import React from "react";
import { ITask } from "@/types";
import { TaskCard } from "./TaskCard";
import { Button } from "@/components/ui/button";
import { Plus, CheckCircle2, Clock, Circle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface TaskKanbanProps {
  tasks: ITask[];
  isLoading: boolean;
  onEdit: (task: ITask) => void;
  onDelete: (task: ITask) => void;
  onCreateTask: () => void;
}

export function TaskKanban({
  tasks,
  isLoading,
  onEdit,
  onDelete,
  onCreateTask,
}: TaskKanbanProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((col) => (
          <div
            key={col}
            className="rounded-xl border border-border/60 bg-muted/20 p-3.5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-24 rounded" />
              <Skeleton className="h-5 w-6 rounded-full" />
            </div>
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        ))}
      </div>
    );
  }

  const todoTasks = tasks.filter((t) => t.status === "todo" || t.status === "pending");
  const inProgressTasks = tasks.filter((t) => t.status === "in_progress");
  const completedTasks = tasks.filter((t) => t.status === "completed");

  const columns = [
    {
      id: "todo",
      title: "Todo",
      icon: Circle,
      color: "text-blue-500",
      tasks: todoTasks,
    },
    {
      id: "in_progress",
      title: "In Progress",
      icon: Clock,
      color: "text-amber-500",
      tasks: inProgressTasks,
    },
    {
      id: "completed",
      title: "Completed",
      icon: CheckCircle2,
      color: "text-success",
      tasks: completedTasks,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
      {columns.map((col) => {
        const Icon = col.icon;

        return (
          <div
            key={col.id}
            className="flex flex-col rounded-xl border border-border/70 bg-card/40 backdrop-blur-sm p-3.5 space-y-3 min-h-[420px]"
          >
            {/* Column Header */}
            <div className="flex items-center justify-between pb-2 border-b border-border/50">
              <div className="flex items-center gap-2">
                <Icon className={`h-4 w-4 ${col.color}`} />
                <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
                  {col.title}
                </h3>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-muted text-muted-foreground">
                  {col.tasks.length}
                </span>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={onCreateTask}
                className="h-6 w-6 text-muted-foreground hover:text-foreground"
                aria-label={`Add task to ${col.title}`}
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Task Cards Stack */}
            <div className="space-y-2.5 flex-1 overflow-y-auto">
              {col.tasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 text-center rounded-lg border border-dashed border-border/60 bg-muted/10 h-36">
                  <p className="text-xs text-muted-foreground">
                    No {col.title.toLowerCase()} tasks
                  </p>
                </div>
              ) : (
                col.tasks.map((task) => (
                  <TaskCard
                    key={task._id}
                    task={task}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
