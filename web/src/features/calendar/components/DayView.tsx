"use client";

import React, { useRef, useEffect } from "react";
import { ICalendarEntry } from "@/types";
import { formatTime, formatDate } from "@/lib/utils";
import {
  CheckSquare,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  MapPin,
  Tag,
  AlertCircle,
} from "lucide-react";

interface DayViewProps {
  currentDate: Date;
  entries: ICalendarEntry[];
  onSelectEntry: (entry: ICalendarEntry) => void;
  onSelectSlot: (dateKey: string, hour: number) => void;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT = 64; // px per hour slot

export function DayView({
  currentDate,
  entries,
  onSelectEntry,
  onSelectSlot,
}: DayViewProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const now = new Date();
  const isToday = currentDate.toDateString() === now.toDateString();

  const year = currentDate.getFullYear();
  const month = String(currentDate.getMonth() + 1).padStart(2, "0");
  const day = String(currentDate.getDate()).padStart(2, "0");
  const dateKey = `${year}-${month}-${day}`;

  // Filter entries for this date
  const dayEntries = entries.filter((entry) => {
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

  const allDayEntries = dayEntries.filter(
    (e) => e.allDay || (!e.startAt && e.dueDateKey)
  );
  const timedEntries = dayEntries.filter((e) => !e.allDay && e.startAt);

  // Scroll to 8 AM on mount
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 7.5 * HOUR_HEIGHT;
    }
  }, []);

  return (
    <div className="flex flex-col h-full bg-card rounded-xl border border-border shadow-xs overflow-hidden">
      {/* Day Overview Banner */}
      <div className="p-3 sm:p-4 border-b border-border bg-muted/30 flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-foreground">
            {currentDate.toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {dayEntries.length} total scheduled{" "}
            {dayEntries.length === 1 ? "item" : "items"} (
            {dayEntries.filter((e) => e.type === "event").length} events,{" "}
            {dayEntries.filter((e) => e.type === "task").length} tasks)
          </p>
        </div>

        {isToday && (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-primary/15 text-primary border border-primary/20">
            Today
          </span>
        )}
      </div>

      {/* All-Day Items Banner if any */}
      {allDayEntries.length > 0 && (
        <div className="p-3 border-b border-border bg-muted/15 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground uppercase">
            <CalendarIcon className="h-3.5 w-3.5 text-primary" />
            <span>All-Day Items ({allDayEntries.length})</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {allDayEntries.map((entry) => (
              <div
                key={entry._id}
                onClick={() => onSelectEntry(entry)}
                className="p-2 rounded-lg border bg-card hover:bg-muted/40 cursor-pointer transition-all flex items-center justify-between gap-2 shadow-2xs"
                style={{ borderLeft: `3px solid ${entry.color || "#3b82f6"}` }}
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {entry.title}
                  </p>
                  <p className="text-[10px] text-muted-foreground capitalize">
                    {entry.type === "task" ? "Task" : entry.category || "Event"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 24-hour Timed Agenda Grid */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto relative grid grid-cols-[68px_1fr] divide-x divide-border/60"
      >
        {/* Time Labels */}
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
                className="relative text-[11px] font-medium text-muted-foreground/80 pr-3 pt-1 text-right border-b border-border/30"
              >
                {label}
              </div>
            );
          })}
        </div>

        {/* Day Schedule Column */}
        <div className="relative bg-background/50 hover:bg-muted/10 transition-colors">
          {/* Hour Clickable Slots */}
          {HOURS.map((hour) => (
            <div
              key={hour}
              onClick={() => onSelectSlot(dateKey, hour)}
              style={{ height: `${HOUR_HEIGHT}px` }}
              className="border-b border-border/30 cursor-pointer hover:bg-primary/5 transition-colors group flex items-start pl-2 pt-1"
            >
              <span className="text-[10px] text-muted-foreground/0 group-hover:text-muted-foreground/60 transition-colors">
                + Click to schedule
              </span>
            </div>
          ))}

          {/* Current Time Indicator Red Line */}
          {isToday && (
            <div
              className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
              style={{
                top: `${(now.getHours() + now.getMinutes() / 60) * HOUR_HEIGHT}px`,
              }}
            >
              <div className="h-2.5 w-2.5 rounded-full bg-destructive -ml-1.5 ring-2 ring-background" />
              <div className="h-[2px] flex-1 bg-destructive" />
            </div>
          )}

          {/* Positioned Timed Cards */}
          {timedEntries.map((entry) => {
            const startDate = new Date(entry.startAt!);
            const endDate = entry.endAt
              ? new Date(entry.endAt)
              : new Date(startDate.getTime() + 60 * 60 * 1000);

            const startHour = startDate.getHours() + startDate.getMinutes() / 60;
            let endHour = endDate.getHours() + endDate.getMinutes() / 60;
            if (endDate.getDate() !== startDate.getDate()) endHour = 24;

            const durationHours = Math.max(0.6, endHour - startHour);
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
                  backgroundColor: `${entry.color || "#3b82f6"}18`,
                  borderLeft: `4px solid ${entry.color || "#3b82f6"}`,
                }}
                className={`absolute inset-x-2 sm:inset-x-4 z-10 rounded-lg p-2.5 cursor-pointer shadow-xs overflow-hidden transition-all hover:scale-[1.005] hover:brightness-105 ${
                  isCompleted ? "opacity-60 line-through" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground truncate">
                    {isTask ? (
                      isCompleted ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                      ) : (
                        <CheckSquare className="h-3.5 w-3.5 shrink-0 text-primary" />
                      )
                    ) : (
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: entry.color || "#3b82f6" }}
                      />
                    )}
                    <span className="truncate">{entry.title}</span>
                  </div>

                  <span
                    className="text-[9px] font-bold px-1.5 py-0.2 rounded capitalize shrink-0"
                    style={{
                      backgroundColor: `${entry.color || "#3b82f6"}25`,
                      color: entry.color || "#3b82f6",
                    }}
                  >
                    {isTask ? "Task" : entry.category || "Event"}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[10px] text-muted-foreground mt-1 flex-wrap font-medium">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatTime(entry.startAt)} – {entry.endAt ? formatTime(entry.endAt) : ""}
                  </span>

                  {entry.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {entry.location}
                    </span>
                  )}
                </div>

                {entry.description && height > 60 && (
                  <p className="text-[10px] text-muted-foreground/80 line-clamp-1 mt-1">
                    {entry.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
