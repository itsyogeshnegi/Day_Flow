"use client";

import React from "react";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { IHabitWithStatus } from "@/types";
import {
  Flame,
  Award,
  CheckCircle2,
  Percent,
  Clock,
  Calendar,
  Archive,
  RotateCcw,
  Trash2,
  Edit2,
} from "lucide-react";
import { HabitHistoryCalendar } from "./HabitHistoryCalendar";
import { useHabitLogs, useHabitStats } from "../hooks/useHabits";

interface HabitDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  habit: IHabitWithStatus | null;
  onEdit: (habit: IHabitWithStatus) => void;
  onArchive: (habit: IHabitWithStatus) => void;
  onRestore: (habit: IHabitWithStatus) => void;
  onDelete: (habit: IHabitWithStatus) => void;
}

export function HabitDetailDialog({
  open,
  onOpenChange,
  habit,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
}: HabitDetailDialogProps) {
  const habitId = habit?._id;
  const { data: logs = [] } = useHabitLogs(habitId);
  const { data: stats } = useHabitStats(habitId);

  if (!habit) return null;

  const isArchived = !!habit.archivedAt;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="space-y-4 overflow-x-hidden">
        {/* Header with Color Accent Stripe */}
        <div className="flex items-start gap-3">
          <div
            className="w-3.5 h-10 rounded-full shrink-0 mt-0.5"
            style={{ backgroundColor: habit.color || "#3b82f6" }}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-muted text-muted-foreground uppercase tracking-wider">
                {habit.category}
              </span>
              {isArchived && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-destructive/15 text-destructive uppercase">
                  Archived
                </span>
              )}
              {habit.reminderEnabled && habit.reminderTimeLocal && (
                <span className="text-[10px] font-medium text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {habit.reminderTimeLocal}
                </span>
              )}
            </div>

            <DialogTitle className="text-lg font-bold text-foreground">
              {habit.name}
            </DialogTitle>
          </div>
        </div>

        {habit.description && (
          <p className="text-xs text-muted-foreground leading-relaxed">
            {habit.description}
          </p>
        )}

        {/* Performance Statistics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          <div className="p-3 rounded-xl bg-orange-500/10 border border-orange-500/20 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400 flex items-center justify-center gap-1">
              <Flame className="h-3 w-3 fill-current" />
              Current
            </p>
            <p className="text-lg font-bold text-orange-600 dark:text-orange-400 mt-0.5">
              {stats?.currentStreak ?? habit.currentStreak ?? 0}d
            </p>
          </div>

          <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-primary flex items-center justify-center gap-1">
              <Award className="h-3 w-3" />
              Best
            </p>
            <p className="text-lg font-bold text-primary mt-0.5">
              {stats?.longestStreak ?? habit.longestStreak ?? 0}d
            </p>
          </div>

          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1">
              <CheckCircle2 className="h-3 w-3" />
              Completed
            </p>
            <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {stats?.completedDays ?? habit.totalCompletions ?? 0}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center justify-center gap-1">
              <Percent className="h-3 w-3" />
              Rate
            </p>
            <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
              {stats?.completionPercentage ?? habit.completionPercentage ?? 0}%
            </p>
          </div>
        </div>

        {/* Monthly History Heatmap */}
        <div className="pt-2">
          <HabitHistoryCalendar habit={habit} logs={logs} />
        </div>

        {/* Action Buttons Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-border mt-4 flex-wrap gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onDelete(habit);
              onOpenChange(false);
            }}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8 px-2.5 gap-1.5"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </Button>

          <div className="flex items-center gap-2">
            {isArchived ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onRestore(habit);
                  onOpenChange(false);
                }}
                className="h-8 gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore</span>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onArchive(habit);
                  onOpenChange(false);
                }}
                className="h-8 gap-1.5 text-muted-foreground"
              >
                <Archive className="h-3.5 w-3.5" />
                <span>Archive</span>
              </Button>
            )}

            <Button
              size="sm"
              onClick={() => {
                onOpenChange(false);
                onEdit(habit);
              }}
              className="h-8 gap-1.5"
            >
              <Edit2 className="h-3.5 w-3.5" />
              <span>Edit Habit</span>
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
