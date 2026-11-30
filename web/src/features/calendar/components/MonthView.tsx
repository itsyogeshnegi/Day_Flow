"use client";

import React from "react";
import { ICalendarEntry } from "@/types";
import { formatTime } from "@/lib/utils";
import { CheckSquare, Calendar as CalendarIcon, CheckCircle2 } from "lucide-react";

interface MonthViewProps {
  currentDate: Date;
  selectedDate: Date;
  entries: ICalendarEntry[];
  onSelectDate: (date: Date) => void;
  onSelectEntry: (entry: ICalendarEntry) => void;
  onQuickAdd?: (dateStr: string) => void;
}

export function MonthView({
  currentDate,
  selectedDate,
  entries,
  onSelectDate,
  onSelectEntry,
  onQuickAdd,
}: MonthViewProps) {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // 1st day of month
  const firstDayOfMonth = new Date(year, month, 1);
  const startDayOfWeek = firstDayOfMonth.getDay(); // 0 = Sun

  // Calculate grid start date (Sunday of the first week)
  const gridStartDate = new Date(firstDayOfMonth);
  gridStartDate.setDate(firstDayOfMonth.getDate() - startDayOfWeek);

  // Generate 42 cells (6 weeks x 7 days)
  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStartDate);
    d.setDate(gridStartDate.getDate() + i);
    days.push(d);
  }

  const todayStr = new Date().toDateString();
  const selectedStr = selectedDate.toDateString();

  const getDayKey = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  // Helper to determine if an entry falls on this date
  const getEntriesForDate = (dateKey: string) => {
    return entries.filter((entry) => {
      // 1. Check startDateKey & endDateKey
      if (entry.startDateKey && entry.endDateKey) {
        if (entry.startDateKey <= dateKey && dateKey <= entry.endDateKey) {
          return true;
        }
      }

      // 2. Check dueDateKey for tasks
      if (entry.dueDateKey === dateKey) {
        return true;
      }

      // 3. Fallback: check startAt
      if (entry.startAt) {
        const startKey = entry.startAt.split("T")[0];
        const endKey = entry.endAt ? entry.endAt.split("T")[0] : startKey;
        if (startKey <= dateKey && dateKey <= endKey) {
          return true;
        }
      }

      return false;
    });
  };

  const weekDayHeaders = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="flex flex-col h-full bg-card rounded-xl border border-border shadow-xs overflow-hidden">
      {/* 7-day week headers */}
      <div className="grid grid-cols-7 border-b border-border/80 bg-muted/40 text-center">
        {weekDayHeaders.map((dayName, idx) => (
          <div
            key={dayName}
            className={`py-2 text-[11px] font-bold tracking-wider uppercase ${
              idx === 0 || idx === 6
                ? "text-muted-foreground/70"
                : "text-muted-foreground"
            }`}
          >
            {dayName}
          </div>
        ))}
      </div>

      {/* 6x7 Month Grid */}
      <div className="grid grid-cols-7 grid-rows-6 flex-1 divide-x divide-y divide-border/60 bg-muted/10">
        {days.map((dayDate) => {
          const isCurrentMonth = dayDate.getMonth() === month;
          const isToday = dayDate.toDateString() === todayStr;
          const isSelected = dayDate.toDateString() === selectedStr;
          const dateKey = getDayKey(dayDate);
          const dayEntries = getEntriesForDate(dateKey);
          const maxVisible = 3;
          const visibleEntries = dayEntries.slice(0, maxVisible);
          const overflowCount = dayEntries.length - maxVisible;

          return (
            <div
              key={dateKey}
              onClick={() => onSelectDate(dayDate)}
              className={`min-h-[90px] sm:min-h-[110px] p-1.5 flex flex-col justify-between transition-colors cursor-pointer select-none relative group ${
                !isCurrentMonth ? "bg-muted/30 text-muted-foreground/50" : "bg-card hover:bg-muted/30"
              } ${isSelected ? "ring-2 ring-primary ring-inset z-10" : ""}`}
            >
              {/* Day Number Header */}
              <div className="flex items-center justify-between mb-1">
                <span
                  className={`text-xs font-semibold flex items-center justify-center rounded-full transition-transform ${
                    isToday
                      ? "h-6 w-6 bg-primary text-primary-foreground font-bold shadow-xs"
                      : isCurrentMonth
                      ? "text-foreground"
                      : "text-muted-foreground/60"
                  }`}
                >
                  {dayDate.getDate()}
                </span>

                {onQuickAdd && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickAdd(dateKey);
                    }}
                    className="opacity-0 group-hover:opacity-100 text-[10px] font-bold px-1.5 py-0.5 rounded bg-muted hover:bg-primary hover:text-primary-foreground transition-opacity"
                    title="Quick add event"
                  >
                    +
                  </button>
                )}
              </div>

              {/* Entries List */}
              <div className="flex-1 space-y-1 overflow-hidden">
                {visibleEntries.map((entry) => {
                  const isTask = entry.type === "task";
                  const isCompleted = entry.status === "completed";

                  return (
                    <button
                      key={entry._id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectEntry(entry);
                      }}
                      className={`w-full text-left px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-medium flex items-center gap-1 truncate transition-all hover:scale-[1.01] hover:brightness-105 ${
                        isCompleted ? "opacity-60 line-through" : ""
                      }`}
                      style={{
                        backgroundColor: `${entry.color || "#3b82f6"}18`,
                        borderLeft: `3px solid ${entry.color || "#3b82f6"}`,
                        color: entry.color || "#3b82f6",
                      }}
                      title={`${entry.title} (${isTask ? "Task" : "Event"})`}
                    >
                      {isTask ? (
                        isCompleted ? (
                          <CheckCircle2 className="h-2.5 w-2.5 shrink-0" />
                        ) : (
                          <CheckSquare className="h-2.5 w-2.5 shrink-0" />
                        )
                      ) : (
                        <span
                          className="h-1.5 w-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: entry.color || "#3b82f6" }}
                        />
                      )}

                      {!entry.allDay && entry.startAt && (
                        <span className="font-semibold shrink-0 text-[9px] opacity-80">
                          {formatTime(entry.startAt).replace(":00", "")}
                        </span>
                      )}

                      <span className="truncate text-foreground/90 font-medium">
                        {entry.title}
                      </span>
                    </button>
                  );
                })}

                {overflowCount > 0 && (
                  <div className="text-[10px] font-semibold text-muted-foreground px-1.5 pt-0.5">
                    +{overflowCount} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
