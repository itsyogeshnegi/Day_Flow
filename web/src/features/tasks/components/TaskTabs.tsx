"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { TaskTabFilter } from "../types/task.types";
import { ITaskSummary } from "@/types";
import {
  ListTodo,
  Calendar,
  Clock,
  AlertCircle,
  PlayCircle,
  CheckCircle2,
} from "lucide-react";

interface TaskTabsProps {
  currentView: TaskTabFilter;
  onSelectView: (view: TaskTabFilter) => void;
  summary?: ITaskSummary;
}

export function TaskTabs({ currentView, onSelectView, summary }: TaskTabsProps) {
  const tabs: Array<{
    id: TaskTabFilter;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
    badgeVariant?: "default" | "destructive" | "warning";
  }> = [
    {
      id: "all",
      label: "All Tasks",
      icon: ListTodo,
      count: summary ? summary.totalActive + summary.totalCompleted : undefined,
    },
    {
      id: "today",
      label: "Today",
      icon: Calendar,
      count: summary?.todayTasks,
    },
    {
      id: "upcoming",
      label: "Upcoming",
      icon: Clock,
    },
    {
      id: "overdue",
      label: "Overdue",
      icon: AlertCircle,
      count: summary?.overdueTasks,
      badgeVariant: "destructive",
    },
    {
      id: "in_progress",
      label: "In Progress",
      icon: PlayCircle,
      count: summary?.inProgressTasks,
    },
    {
      id: "completed",
      label: "Completed",
      icon: CheckCircle2,
      count: summary?.totalCompleted,
    },
  ];

  return (
    <div className="-mx-1 px-1 flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none border-b border-border/60 max-w-full">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = currentView === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectView(tab.id)}
            className={cn(
              "flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg transition-all whitespace-nowrap select-none shrink-0",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span
                className={cn(
                  "ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-semibold leading-tight shrink-0",
                  isActive
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : tab.badgeVariant === "destructive"
                    ? "bg-destructive/15 text-destructive"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
