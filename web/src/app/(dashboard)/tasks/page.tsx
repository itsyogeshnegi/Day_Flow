"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, LayoutList, KanbanSquare } from "lucide-react";
import {
  useTasks,
  useTaskSummary,
  useTaskFilters,
  TaskTabs,
  TaskSearch,
  TaskFilters,
  TaskList,
  TaskViewMode,
  ITask,
} from "@/features/tasks";

const TaskKanban = dynamic(
  () => import("@/features/tasks/components/TaskKanban").then((m) => m.TaskKanban),
  { ssr: false, loading: () => <Skeleton className="h-96 w-full rounded-2xl" /> }
);
const TaskDialog = dynamic(
  () => import("@/features/tasks/components/TaskDialog").then((m) => m.TaskDialog),
  { ssr: false }
);
const TaskDeleteDialog = dynamic(
  () => import("@/features/tasks/components/TaskDeleteDialog").then((m) => m.TaskDeleteDialog),
  { ssr: false }
);

export default function TasksPage() {
  const [viewMode, setViewMode] = useState<TaskViewMode>("list");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ITask | null>(null);
  const [deletingTask, setDeletingTask] = useState<ITask | null>(null);

  // Filters, search & pagination hook
  const {
    filters,
    searchInput,
    setSearchInput,
    setView,
    setPriority,
    setCategory,
    setStatus,
    setSorting,
    setPage,
    resetFilters,
    hasActiveFilters,
    queryParams,
  } = useTaskFilters("all");

  // Server state with TanStack Query
  const { data, isLoading } = useTasks(queryParams);
  const { data: summary } = useTaskSummary();

  const tasks = data?.tasks || [];
  const pagination = data?.pagination;

  const handleEdit = (task: ITask) => {
    setEditingTask(task);
  };

  const handleDelete = (task: ITask) => {
    setDeletingTask(task);
  };

  const handleOpenCreate = () => {
    setEditingTask(null);
    setCreateDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="My Tasks"
        description="Organize, prioritize, and execute your engineering workflow with clarity."
      >
        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex items-center border border-border rounded-lg p-0.5 bg-muted/40">
            <Button
              variant={viewMode === "list" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("list")}
              className="h-8 px-2.5 text-xs gap-1.5"
              aria-label="List view"
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">List</span>
            </Button>
            <Button
              variant={viewMode === "board" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("board")}
              className="h-8 px-2.5 text-xs gap-1.5"
              aria-label="Board view"
            >
              <KanbanSquare className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Kanban</span>
            </Button>
          </div>

          {/* Add Task Button */}
          <Button size="sm" onClick={handleOpenCreate} className="gap-1.5 h-8 shadow-sm">
            <Plus className="h-4 w-4" />
            <span>Add Task</span>
          </Button>
        </div>
      </PageHeader>

      {/* View Tabs */}
      <TaskTabs
        currentView={filters.view}
        onSelectView={setView}
        summary={summary}
      />

      {/* Search & Filter Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex-1 max-w-md">
            <TaskSearch value={searchInput} onChange={setSearchInput} />
          </div>

          <TaskFilters
            filters={filters}
            onPriorityChange={setPriority}
            onCategoryChange={setCategory}
            onStatusChange={setStatus}
            onSortChange={setSorting}
            onReset={resetFilters}
            hasActiveFilters={hasActiveFilters}
          />
        </div>
      </div>

      {/* Main Content: List or Kanban */}
      {viewMode === "list" ? (
        <TaskList
          tasks={tasks}
          isLoading={isLoading}
          pagination={pagination}
          currentView={filters.view}
          hasFilters={hasActiveFilters}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onPageChange={setPage}
          onCreateTask={handleOpenCreate}
          onClearFilters={resetFilters}
        />
      ) : (
        <TaskKanban
          tasks={tasks}
          isLoading={isLoading}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onCreateTask={handleOpenCreate}
        />
      )}

      {/* Create / Edit Dialog */}
      <TaskDialog
        open={createDialogOpen || !!editingTask}
        onOpenChange={(open: boolean) => {
          if (!open) {
            setCreateDialogOpen(false);
            setEditingTask(null);
          }
        }}
        taskToEdit={editingTask}
      />

      {/* Delete Confirmation Dialog */}
      <TaskDeleteDialog
        open={!!deletingTask}
        onOpenChange={(open: boolean) => {
          if (!open) setDeletingTask(null);
        }}
        task={deletingTask}
      />
    </div>
  );
}
