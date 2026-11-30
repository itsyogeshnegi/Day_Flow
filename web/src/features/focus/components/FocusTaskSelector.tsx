"use client";

import React, { useState } from "react";
import { ITask } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Target, X, Search, ChevronDown } from "lucide-react";

interface FocusTaskSelectorProps {
  tasks: ITask[];
  selectedTaskId: string | null;
  onSelectTask: (taskId: string | null) => void;
  disabled?: boolean;
}

export function FocusTaskSelector({
  tasks,
  selectedTaskId,
  onSelectTask,
  disabled = false,
}: FocusTaskSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selectedTask = tasks.find((t) => t._id === selectedTaskId);

  // Filter tasks by title or tag
  const filteredTasks = tasks.filter((t) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      t.tags?.some((tag) => tag.toLowerCase().includes(q)) ||
      t.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="relative w-full max-w-md mx-auto">
      {/* Selected Task Display / Dropdown Trigger */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
          className={`flex-1 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left text-xs transition-all ${
            selectedTask
              ? "bg-card border-primary/30 text-foreground shadow-sm"
              : "bg-secondary/40 border-border/60 text-muted-foreground hover:bg-secondary/60"
          } ${disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
        >
          <div className="flex items-center gap-2.5 truncate">
            <Target className="h-4 w-4 shrink-0 text-primary" />
            {selectedTask ? (
              <div className="truncate">
                <span className="font-semibold text-foreground block truncate">
                  {selectedTask.title}
                </span>
                <span className="text-[10px] text-muted-foreground capitalize">
                  {selectedTask.category} • {selectedTask.priority} priority
                </span>
              </div>
            ) : (
              <span className="font-medium">Link a task to this session (optional)...</span>
            )}
          </div>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        </button>

        {selectedTaskId && !disabled && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onSelectTask(null)}
            className="h-9 w-9 p-0 rounded-lg text-muted-foreground hover:text-foreground"
            title="Unlink task"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 z-50 rounded-xl border border-border/80 bg-popover/95 backdrop-blur-md p-2 shadow-xl animate-in fade-in-0 zoom-in-95">
          {/* Search box */}
          <div className="relative mb-2">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search active tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-border/60 bg-background/80 pl-8 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              autoFocus
            />
          </div>

          {/* Task list */}
          <div className="max-h-56 overflow-y-auto space-y-1">
            <button
              type="button"
              onClick={() => {
                onSelectTask(null);
                setIsOpen(false);
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs rounded-lg text-left text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            >
              <span>No task (General Focus)</span>
            </button>

            {filteredTasks.length === 0 ? (
              <div className="p-4 text-center text-xs text-muted-foreground">
                No active tasks found matching &quot;{search}&quot;.
              </div>
            ) : (
              filteredTasks.map((task) => {
                const isSelected = task._id === selectedTaskId;
                return (
                  <button
                    key={task._id}
                    type="button"
                    onClick={() => {
                      onSelectTask(task._id);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs rounded-lg text-left transition-colors ${
                      isSelected
                        ? "bg-primary/10 text-primary font-semibold"
                        : "hover:bg-secondary/60 text-foreground"
                    }`}
                  >
                    <div className="truncate flex-1">
                      <div className="truncate">{task.title}</div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Badge variant="outline" className="text-[9px] px-1 py-0 uppercase">
                          {task.category}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground capitalize">
                          {task.priority}
                        </span>
                      </div>
                    </div>
                    {isSelected && <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
