"use client";

import React, { useRef, useEffect } from "react";
import { ICalendarEntry } from "@/types";
import { formatTime } from "@/lib/utils";
import { CheckSquare, Calendar as CalendarIcon, CheckCircle2 } from "lucide-react";

interface WeekViewProps {
  currentDate: Date;
  selectedDate: Date;
  entries: ICalendarEntry[];
  onSelectDate: (date: Date) => void;
  onSelectEntry: (entry: ICalendarEntry) => void;
  onSelectSlot: (dateKey: string, hour: number) => void;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT = 54; // px per hour slot

export function WeekView({
  currentDate,
  selectedDate,
  entries,
  onSelectDate,
  onSelectEntry,
  onSelectSlot,
}: WeekViewProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Calculate 7 days of current week (Sunday to Saturday)
  const startOfWeek = new Date(currentDate);
  startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());

  const weekDays: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    weekDays.push(d);
  }

  const todayStr = new Date().toDateString();
  const now = new Date();

  // Scroll to roughly 8:00 AM on initial mount
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 7.5 * HOUR_HEIGHT;
    }
  }, []);

  const getDayKey = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  // Filter entries for each day
  const getEntriesForDate = (dateKey: string) => {
    return entries.filter((entry) => {
      if (entry.startDateKey && entry.endDateKey) {
        if (entry.startDateKey <= dateKey && dateKey <= entry.endDateKey) {
          return true;
        }
      }
      if (entry.dueDateKey === dateKey) return true;
      if (entry.startAt) {
        const startKey = entry.startAt.split("T")[0];
        const endKey = entry.endAt ? entry.endAt.split("T")[0] : startKey;
        if (startKey <= dateKey && dateKey <= endKey) return true;
      }
      return false;
    });
  };

  return (
    <div className="flex flex-col h-full bg-card rounded-xl border border-border shadow-xs overflow-hidden">
      {/* 7-day header row */}
      <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-border bg-muted/40 text-center">
        {/* Empty corner for time column */}
        <div className="py-2.5 border-r border-border/60 text-[10px] text-muted-foreground font-semibold">
          GMT{now.getTimezoneOffset() <= 0 ? "+" : "-"}{Math.abs(Math.floor(now.getTimezoneOffset() / 60))}
        </div>

        {weekDays.map((dayDate) => {
          const isToday = dayDate.toDateString() === todayStr;
          const isSelected = dayDate.toDateString() === selectedDate.toDateString();
          const dayName = dayDate.toLocaleDateString("en-US", { weekday: "short" });
          const dayNum = dayDate.getDate();

          return (
            <div
              key={dayDate.toISOString()}
              onClick={() => onSelectDate(dayDate)}
              className={`py-2 px-1 border-r border-border/60 last:border-r-0 cursor-pointer transition-colors ${
                isSelected ? "bg-primary/5" : "hover:bg-muted/30"
              }`}
            >
              <p className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                {dayName}
              </p>
              <div className="flex justify-center mt-0.5">
                <span
                  className={`text-xs font-bold h-6 w-6 rounded-full flex items-center justify-center ${
                    isToday
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-foreground"
                  }`}
                >
                  {dayNum}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* All-Day Shelf */}
      <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-border bg-muted/20 min-h-[44px]">
        <div className="text-[10px] font-semibold text-muted-foreground uppercase flex items-center justify-center border-r border-border/60">
          All-day
        </div>

        {weekDays.map((dayDate) => {
          const dateKey = getDayKey(dayDate);
          const allDayEntries = getEntriesForDate(dateKey).filter((e) => e.allDay || (!e.startAt && e.dueDateKey));

          return (
            <div
              key={dateKey}
              className="p-1 border-r border-border/60 last:border-r-0 space-y-1"
            >
              {allDayEntries.map((entry) => (
                <button
                  key={entry._id}
                  type="button"
                  onClick={() => onSelectEntry(entry)}
                  className="w-full text-left px-1.5 py-0.5 rounded text-[10px] font-semibold truncate block transition-transform hover:scale-[1.01]"
                  style={{
                    backgroundColor: `${entry.color || "#3b82f6"}22`,
                    borderLeft: `2.5px solid ${entry.color || "#3b82f6"}`,
                    color: entry.color || "#3b82f6",
                  }}
                  title={entry.title}
                >
                  {entry.title}
                </button>
              ))}
            </div>
          );
        })}
      </div>

      {/* 24-hour Timed Scroll Grid */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto relative grid grid-cols-[56px_repeat(7,1fr)] divide-x divide-border/60"
      >
        {/* Time Labels Column */}
        <div className="bg-muted/10 select-none">
          {HOURS.map((hour) => {
            const label =
              hour === 0
                ? "12 AM"
                : hour < 12
                ? `${hour} AM`
                : hour === 12
                ? "12 PM"
                : `${hour - 12} PM`;

            return (
              <div
                key={hour}
                style={{ height: `${HOUR_HEIGHT}px` }}
                className="relative text-[10px] font-medium text-muted-foreground/80 pr-2 pt-0.5 text-right border-b border-border/30"
              >
                {label}
              </div>
            );
          })}
        </div>

        {/* 7 Day Columns with absolute event positioning */}
        {weekDays.map((dayDate) => {
          const dateKey = getDayKey(dayDate);
          const isToday = dayDate.toDateString() === todayStr;
          const timedEntries = getEntriesForDate(dateKey).filter(
            (e) => !e.allDay && e.startAt
          );

          // Calculate current time line position if today
          const nowHour = now.getHours() + now.getMinutes() / 60;
          const nowTop = nowHour * HOUR_HEIGHT;

          return (
            <div
              key={dateKey}
              className="relative bg-background/50 hover:bg-muted/10 transition-colors"
            >
              {/* Hour guide lines */}
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  onClick={() => onSelectSlot(dateKey, hour)}
                  style={{ height: `${HOUR_HEIGHT}px` }}
                  className="border-b border-border/30 cursor-pointer hover:bg-primary/5 transition-colors"
                />
              ))}

              {/* Current Time Indicator Red Line */}
              {isToday && (
                <div
                  className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
                  style={{ top: `${nowTop}px` }}
                >
                  <div className="h-2 w-2 rounded-full bg-destructive -ml-1 ring-2 ring-background" />
                  <div className="h-[2px] flex-1 bg-destructive" />
                </div>
              )}

              {/* Positioned Timed Cards */}
              {timedEntries.map((entry) => {
                const startDate = new Date(entry.startAt!);
                const endDate = entry.endAt
                  ? new Date(entry.endAt)
                  : new Date(startDate.getTime() + 60 * 60 * 1000);

                const startHour =
                  startDate.getHours() + startDate.getMinutes() / 60;
                let endHour =
                  endDate.getHours() + endDate.getMinutes() / 60;

                // Handle multi-day clamp to end of day
                if (endDate.getDate() !== startDate.getDate()) {
                  endHour = 24;
                }

                const durationHours = Math.max(0.5, endHour - startHour);
                const top = startHour * HOUR_HEIGHT;
                const height = durationHours * HOUR_HEIGHT;
                const isTask = entry.type === "task";
                const isCompleted = entry.status === "completed";

                return (
                  <div
                    key={entry._id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectEntry(entry);
                    }}
                    style={{
                      top: `${top + 1}px`,
                      height: `${height - 2}px`,
                      backgroundColor: `${entry.color || "#3b82f6"}22`,
                      borderLeft: `3px solid ${entry.color || "#3b82f6"}`,
                    }}
                    className={`absolute inset-x-1 z-10 rounded-md p-1.5 cursor-pointer shadow-xs overflow-hidden transition-all hover:scale-[1.01] hover:brightness-105 ${
                      isCompleted ? "opacity-60 line-through" : ""
                    }`}
                  >
                    <div className="flex items-center gap-1 text-[10px] font-bold text-foreground truncate">
                      {isTask ? (
                        isCompleted ? (
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-primary" />
                        ) : (
                          <CheckSquare className="h-3 w-3 shrink-0 text-primary" />
                        )
                      ) : (
                        <span
                          className="h-1.5 w-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: entry.color || "#3b82f6" }}
                        />
                      )}
                      <span className="truncate">{entry.title}</span>
                    </div>

                    <p className="text-[9px] font-medium text-muted-foreground mt-0.5 truncate">
                      {formatTime(entry.startAt)} – {entry.endAt ? formatTime(entry.endAt) : ""}
                    </p>

                    {entry.location && height > 45 && (
                      <p className="text-[9px] text-muted-foreground/80 truncate mt-0.5">
                        📍 {entry.location}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
