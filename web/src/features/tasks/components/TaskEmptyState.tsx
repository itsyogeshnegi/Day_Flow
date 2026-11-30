"use client";

import React from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { TaskTabFilter } from "../types/task.types";
import {
  ListTodo,
  Calendar,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Search,
  Sparkles,
} from "lucide-react";

interface TaskEmptyStateProps {
  view: TaskTabFilter;
  hasFilters: boolean;
  onAction?: () => void;
  onClearFilters?: () => void;
}

export function TaskEmptyState({
  view,
  hasFilters,
  onAction,
  onClearFilters,
}: TaskEmptyStateProps) {
  if (hasFilters) {
    return (
      <EmptyState
        icon={Search}
        title="No matching tasks found"
        description="Try adjusting your search terms or active filters to find what you're looking for."
        actionLabel={onClearFilters ? "Clear All Filters" : undefined}
        onAction={onClearFilters}
      />
    );
  }

  switch (view) {
    case "today":
      return (
        <EmptyState
          icon={Calendar}
          title="No tasks scheduled for today"
          description="Plan your day with intention. Add tasks you want to accomplish today."
          actionLabel={onAction ? "Add Task for Today" : undefined}
          onAction={onAction}
        />
      );
    case "overdue":
      return (
        <EmptyState
          icon={ShieldCheck}
          title="No overdue tasks. You're all caught up."
          description="Outstanding work is on schedule. Keep the momentum going!"
          actionLabel={onAction ? "Create New Task" : undefined}
          onAction={onAction}
        />
      );
    case "completed":
      return (
        <EmptyState
          icon={CheckCircle2}
          title="No completed tasks yet. Start with one small win."
          description="Complete tasks to track your achievements and view productivity statistics."
          actionLabel={onAction ? "Create New Task" : undefined}
          onAction={onAction}
        />
      );
    case "in_progress":
      return (
        <EmptyState
          icon={Clock}
          title="No tasks in progress"
          description="Select a task from your Todo backlog to begin focused execution."
          actionLabel={onAction ? "Start a Task" : undefined}
          onAction={onAction}
        />
      );
    case "upcoming":
      return (
        <EmptyState
          icon={Sparkles}
          title="No upcoming tasks"
          description="Your future schedule is clear. Set future due dates to organize your upcoming roadmap."
          actionLabel={onAction ? "Schedule a Task" : undefined}
          onAction={onAction}
        />
      );
    case "all":
    default:
      return (
        <EmptyState
          icon={ListTodo}
          title="No tasks yet. Create your first task and organize your day."
          description="DayFlow helps you organize, track priorities, and execute with clarity."
          actionLabel={onAction ? "Create First Task" : undefined}
          onAction={onAction}
        />
      );
  }
}
