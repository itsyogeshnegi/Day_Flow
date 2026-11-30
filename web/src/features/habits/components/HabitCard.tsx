"use client";

import React from "react";
import { IHabitWithStatus } from "@/types";
import {
  Flame,
  CheckCircle2,
  Circle,
  RotateCcw,
  SkipForward,
  Clock,
  BookOpen,
  Dumbbell,
  Code,
  Brain,
  Heart,
  Briefcase,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const ICON_MAP: Record<string, React.ElementType> = {
  Flame,
  BookOpen,
  Dumbbell,
  Code,
  Brain,
  Heart,
  Briefcase,
  Sparkles,
  Target,
  Zap,
};

interface HabitCardProps {
  habit: IHabitWithStatus;
  onComplete: (habitId: string) => void;
  onSkip: (habitId: string) => void;
  onUndo: (habitId: string) => void;
  onSelect: (habit: IHabitWithStatus) => void;
  isLoading?: boolean;
}

export function HabitCard({
  habit,
  onComplete,
  onSkip,
  onUndo,
  onSelect,
  isLoading = false,
}: HabitCardProps) {
  const IconComponent = ICON_MAP[habit.icon] || Flame;
  const isCompleted = habit.todayStatus === "completed";
  const isSkipped = habit.todayStatus === "skipped";
  const isPending = habit.todayStatus === "pending" || !habit.todayStatus;

  // Schedule summary text
  const scheduleText = (() => {
    if (typeof habit.schedule === "object" && habit.schedule !== null) {
      if (habit.schedule.type === "daily" || habit.schedule.daysOfWeek?.length === 7) {
        return "Daily";
      }
      const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      return habit.schedule.daysOfWeek.map((d: number) => days[d]).join(", ");
    }
    return "Daily";
  })();

  return (
    <div
      onClick={() => onSelect(habit)}
      className={`p-4 rounded-xl border bg-card transition-all cursor-pointer relative group flex flex-col justify-between gap-3 shadow-xs hover:border-primary/40 hover:shadow-sm ${
        isCompleted
          ? "border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-500/10"
          : isSkipped
          ? "border-amber-500/30 bg-amber-500/5 dark:bg-amber-500/10"
          : "border-border"
      }`}
      style={{ borderLeft: `4px solid ${habit.color || "#3b82f6"}` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          {/* Icon Circle */}
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-2xs"
            style={{
              backgroundColor: `${habit.color || "#3b82f6"}18`,
              color: habit.color || "#3b82f6",
            }}
          >
            <IconComponent className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-muted text-muted-foreground uppercase tracking-wider">
                {habit.category}
              </span>

              {habit.reminderEnabled && habit.reminderTimeLocal && (
                <span className="text-[10px] font-medium text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {habit.reminderTimeLocal}
                </span>
              )}
            </div>

            <h4
              className={`text-sm font-bold text-foreground truncate transition-colors ${
                isCompleted ? "line-through opacity-80" : ""
              }`}
            >
              {habit.name}
            </h4>

            {habit.description && (
              <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                {habit.description}
              </p>
            )}
          </div>
        </div>

        {/* Streak Counter Badge */}
        <div className="flex items-center gap-1 shrink-0 px-2.5 py-1 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 font-bold text-xs">
          <Flame className="h-3.5 w-3.5 fill-current" />
          <span>{habit.currentStreak || 0}d</span>
        </div>
      </div>

      {/* Footer: Schedule & Action Buttons */}
      <div className="flex items-center justify-between pt-2 border-t border-border/40 text-xs">
        <span className="text-[11px] font-medium text-muted-foreground truncate max-w-[150px] sm:max-w-[200px]">
          {scheduleText}
        </span>

        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          {isPending && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onSkip(habit._id)}
                disabled={isLoading}
                className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground hover:bg-muted"
                title="Skip for today"
              >
                <SkipForward className="h-3.5 w-3.5 mr-1" />
                <span>Skip</span>
              </Button>

              <Button
                size="sm"
                onClick={() => onComplete(habit._id)}
                disabled={isLoading}
                className="h-8 px-3 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Complete</span>
              </Button>
            </>
          )}

          {isCompleted && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="h-4 w-4" />
                Done
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onUndo(habit._id)}
                disabled={isLoading}
                className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                title="Undo completion"
              >
                <RotateCcw className="h-3 w-3 mr-1" />
                Undo
              </Button>
            </div>
          )}

          {isSkipped && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                Skipped
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onUndo(habit._id)}
                disabled={isLoading}
                className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                title="Undo skip"
              >
                <RotateCcw className="h-3 w-3 mr-1" />
                Undo
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
