"use client";

import React from "react";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";
import { TaskFilterState } from "../types/task.types";

interface TaskFiltersProps {
  filters: TaskFilterState;
  onPriorityChange: (priority: string) => void;
  onCategoryChange: (category: string) => void;
  onStatusChange: (status: string) => void;
  onSortChange: (sortBy: TaskFilterState["sortBy"], sortOrder: TaskFilterState["sortOrder"]) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

export function TaskFilters({
  filters,
  onPriorityChange,
  onCategoryChange,
  onStatusChange,
  onSortChange,
  onReset,
  hasActiveFilters,
}: TaskFiltersProps) {
  const handleSortCombined = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    switch (val) {
      case "newest":
        onSortChange("createdAt", "desc");
        break;
      case "oldest":
        onSortChange("createdAt", "asc");
        break;
      case "due_asc":
        onSortChange("dueAt", "asc");
        break;
      case "due_desc":
        onSortChange("dueAt", "desc");
        break;
      case "priority":
        onSortChange("priority", "desc");
        break;
      case "title":
        onSortChange("title", "asc");
        break;
      default:
        onSortChange("createdAt", "desc");
    }
  };

  const currentSortVal = (() => {
    if (filters.sortBy === "createdAt" && filters.sortOrder === "desc") return "newest";
    if (filters.sortBy === "createdAt" && filters.sortOrder === "asc") return "oldest";
    if (filters.sortBy === "dueAt" && filters.sortOrder === "asc") return "due_asc";
    if (filters.sortBy === "dueAt" && filters.sortOrder === "desc") return "due_desc";
    if (filters.sortBy === "priority") return "priority";
    if (filters.sortBy === "title") return "title";
    return "newest";
  })();

  return (
    <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2 sm:gap-2.5 w-full">
      {/* Priority Filter */}
      <div className="w-full sm:w-32 min-w-0">
        <Select
          value={filters.priority}
          onChange={(e) => onPriorityChange(e.target.value)}
          aria-label="Filter by priority"
        >
          <option value="all">All Priorities</option>
          <option value="urgent">🔴 Urgent</option>
          <option value="high">🟠 High</option>
          <option value="medium">🟡 Medium</option>
          <option value="low">🟢 Low</option>
        </Select>
      </div>

      {/* Category Filter */}
      <div className="w-full sm:w-32 min-w-0">
        <Select
          value={filters.category}
          onChange={(e) => onCategoryChange(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="all">All Categories</option>
          <option value="work">Work</option>
          <option value="personal">Personal</option>
          <option value="study">Study</option>
          <option value="health">Health</option>
          <option value="finance">Finance</option>
          <option value="other">Other</option>
        </Select>
      </div>

      {/* Status Filter (when viewing 'all' tab) */}
      {filters.view === "all" && (
        <div className="w-full sm:w-32 min-w-0">
          <Select
            value={filters.status}
            onChange={(e) => onStatusChange(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            <option value="todo">Todo</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        </div>
      )}

      {/* Sort By */}
      <div className={filters.view === "all" ? "w-full sm:w-36 min-w-0 sm:ml-auto" : "w-full col-span-2 sm:col-span-1 sm:w-36 min-w-0 sm:ml-auto"}>
        <Select
          value={currentSortVal}
          onChange={handleSortCombined}
          aria-label="Sort tasks"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="due_asc">Due Date (Earliest)</option>
          <option value="due_desc">Due Date (Latest)</option>
          <option value="priority">Priority (High to Low)</option>
          <option value="title">Title (A-Z)</option>
        </Select>
      </div>

      {/* Reset Filter Button */}
      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="col-span-2 sm:col-span-1 text-xs text-muted-foreground hover:text-foreground h-9 px-2.5 w-full sm:w-auto justify-center"
        >
          <RotateCcw className="h-3.5 w-3.5 mr-1" />
          Reset
        </Button>
      )}
    </div>
  );
}
