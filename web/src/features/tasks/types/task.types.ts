import { ITask, ISubtask, TaskPriority, TaskStatus, TaskCategory, ITaskSummary, IPaginationMeta } from "@/types";

export type { ITask, ISubtask, TaskPriority, TaskStatus, TaskCategory, ITaskSummary, IPaginationMeta };

export type TaskViewMode = "list" | "board";

export type TaskTabFilter = "all" | "today" | "upcoming" | "overdue" | "in_progress" | "completed";

export interface TaskFilterState {
  search: string;
  status: string;
  priority: string;
  category: string;
  tag: string;
  view: TaskTabFilter;
  sortBy: "createdAt" | "dueAt" | "priority" | "title" | "updatedAt";
  sortOrder: "asc" | "desc";
  page: number;
  limit: number;
}
