"use client";

import React, { useState } from "react";
import { IHabit, IHabitLog } from "@/types";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  SkipForward,
  X,
  Circle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  isHabitScheduledOnDate,
  compareDateKeys,
  getLocalDateKey,
} from "@/server/utils/date.utils";

interface HabitHistoryCalendarProps {
  habit: IHabit;
  logs: IHabitLog[];
}

export function HabitHistoryCalendar({ habit, logs }: HabitHistoryCalendarProps) {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const todayKey = getLocalDateKey(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Month navigation
  const prevMonth = () => {
    const d = new Date(currentDate);
    d.setMonth(d.getMonth() - 1);
    setCurrentDate(d);
  };

  const nextMonth = () => {
    const d = new Date(currentDate);
    d.setMonth(d.getMonth() + 1);
    setCurrentDate(d);
  };

  const monthTitle = currentDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  // Calculate days in month
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const logsMap = new Map<string, "completed" | "skipped" | "missed">();
  for (const log of logs) {
    logsMap.set(log.dateKey, log.status);
  }

  // Generate 42 cells (6 rows of 7 days)
  const cells = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ dayNum: d, dateKey: dateStr });
  }

  const weekHeaders = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="space-y-3 p-3.5 bg-muted/20 rounded-xl border border-border/60">
      {/* Month Navigator Header */}
      <div className="flex items-center justify-between">
        <h5 className="text-xs font-bold text-foreground">{monthTitle}</h5>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={prevMonth}
            className="h-6 w-6 text-muted-foreground hover:text-foreground"
            aria-label="Previous Month"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={nextMonth}
            className="h-6 w-6 text-muted-foreground hover:text-foreground"
            aria-label="Next Month"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* 7-column header */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {weekHeaders.map((h) => (
          <div key={h} className="text-[10px] font-bold text-muted-foreground uppercase">
            {h}
          </div>
        ))}
      </div>

      {/* Day cells grid */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell) {
            return <div key={`empty-${idx}`} className="h-8 rounded-md bg-muted/5" />;
          }

          const { dayNum, dateKey } = cell;
          const isToday = dateKey === todayKey;
          const isFuture = compareDateKeys(dateKey, todayKey) > 0;
          const isScheduled = isHabitScheduledOnDate(habit, dateKey);
          const status = logsMap.get(dateKey);

          let bgClass = "bg-muted/10 text-muted-foreground/60";
          let icon = null;

          if (isScheduled) {
            if (status === "completed") {
              bgClass = "bg-emerald-500 text-white font-bold shadow-2xs";
              icon = <Check className="h-2.5 w-2.5 stroke-[3]" />;
            } else if (status === "skipped") {
              bgClass = "bg-amber-500 text-white font-bold shadow-2xs";
              icon = <SkipForward className="h-2.5 w-2.5" />;
            } else if (!isFuture && dateKey !== todayKey) {
              // Past missed scheduled day
              bgClass = "bg-destructive/15 text-destructive border border-destructive/25";
            } else if (dateKey === todayKey) {
              // Today pending
              bgClass = "bg-primary/10 text-primary border border-primary font-bold";
            } else {
              // Future scheduled
              bgClass = "bg-muted/30 text-foreground/80 border border-border/40";
            }
          } else {
            // Not scheduled
            bgClass = "bg-muted/10 text-muted-foreground/30";
          }

          return (
            <div
              key={dateKey}
              className={`h-8 rounded-md flex flex-col items-center justify-center text-[10px] transition-colors relative ${bgClass} ${
                isToday ? "ring-2 ring-primary ring-offset-1 ring-offset-background" : ""
              }`}
              title={`${dateKey}: ${
                !isScheduled
                  ? "Not Scheduled"
                  : status === "completed"
                  ? "Completed"
                  : status === "skipped"
                  ? "Skipped"
                  : isFuture
                  ? "Scheduled"
                  : "Missed"
              }`}
            >
              <span>{dayNum}</span>
              {icon && <span className="absolute bottom-0.5">{icon}</span>}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-2 border-t border-border/40 flex-wrap gap-2">
        <div className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded bg-emerald-500" />
          <span>Completed</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded bg-amber-500" />
          <span>Skipped</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded bg-destructive/30 border border-destructive/50" />
          <span>Missed</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded bg-muted/40" />
          <span>Unscheduled</span>
        </div>
      </div>
    </div>
  );
}
