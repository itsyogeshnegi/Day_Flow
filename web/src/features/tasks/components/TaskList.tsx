"use client";

import React from "react";
import { ITask, IPaginationMeta } from "@/types";
import { TaskItem } from "./TaskItem";
import { TaskEmptyState } from "./TaskEmptyState";
import { TaskTabFilter } from "../types/task.types";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface TaskListProps {
  tasks: ITask[];
  isLoading: boolean;
  pagination?: IPaginationMeta;
  currentView: TaskTabFilter;
  hasFilters: boolean;
  onEdit: (task: ITask) => void;
  onDelete: (task: ITask) => void;
  onPageChange: (page: number) => void;
  onCreateTask: () => void;
  onClearFilters: () => void;
}

export function TaskList({
  tasks,
  isLoading,
  pagination,
  currentView,
  hasFilters,
  onEdit,
  onDelete,
  onPageChange,
  onCreateTask,
  onClearFilters,
}: TaskListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="flex items-center justify-between p-3.5 rounded-xl border border-border/50 bg-card/40"
          >
            <div className="flex items-center gap-3 flex-1">
              <Skeleton className="h-5 w-5 rounded-full" />
              <div className="space-y-1.5 flex-1 max-w-md">
                <Skeleton className="h-4 w-3/4 rounded" />
                <Skeleton className="h-3 w-1/2 rounded" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-14 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <TaskEmptyState
        view={currentView}
        hasFilters={hasFilters}
        onAction={onCreateTask}
        onClearFilters={onClearFilters}
      />
    );
  }

  const currentPage = pagination?.page || 1;
  const totalPages = pagination?.totalPages || 1;
  const totalItems = pagination?.total || tasks.length;

  return (
    <div className="space-y-4">
      {/* Task Rows Stack */}
      <div className="space-y-2">
        {tasks.map((task) => (
          <TaskItem
            key={task._id}
            task={task}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-3 border-t border-border/50 text-xs text-muted-foreground">
          <span>
            Showing <strong className="text-foreground">{tasks.length}</strong> of{" "}
            <strong className="text-foreground">{totalItems}</strong> tasks
          </span>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1}
              className="h-8 text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5 mr-1" />
              Previous
            </Button>
            <span className="text-xs px-2 font-medium">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="h-8 text-xs"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
