"use client";

import React from "react";
import { Flame, CheckCircle2, Award } from "lucide-react";

interface HabitSummaryBarProps {
  totalScheduled: number;
  totalCompleted: number;
  totalPending: number;
  progressPercentage: number;
  bestStreakOverall?: number;
}

export function HabitSummaryBar({
  totalScheduled,
  totalCompleted,
  totalPending,
  progressPercentage,
  bestStreakOverall = 0,
}: HabitSummaryBarProps) {
  return (
    <div className="bg-card p-4 sm:p-5 rounded-xl border border-border shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      {/* Left: Progress info */}
      <div className="space-y-1.5 flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            <span className="font-bold text-foreground">Today&apos;s Discipline</span>
            <span className="text-muted-foreground font-medium text-[11px] truncate">
              ({totalCompleted} of {totalScheduled} completed)
            </span>
          </div>
          <span className="font-bold text-primary shrink-0">{progressPercentage}%</span>
        </div>

        {/* Smooth Progress Bar */}
        <div className="h-2.5 w-full bg-muted/60 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-500 rounded-full transition-all duration-500"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>

      {/* Right: Quick Highlights */}
      <div className="flex items-center gap-4 shrink-0 border-t sm:border-t-0 sm:border-l border-border/60 pt-3 sm:pt-0 sm:pl-4">
        <div className="text-center sm:text-left">
          <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
            Pending
          </p>
          <p className="text-base font-bold text-foreground">{totalPending}</p>
        </div>

        <div className="text-center sm:text-left">
          <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1">
            <Flame className="h-3 w-3 text-orange-500 fill-current" />
            Top Streak
          </p>
          <p className="text-base font-bold text-orange-500">{bestStreakOverall}d</p>
        </div>
      </div>
    </div>
  );
}
