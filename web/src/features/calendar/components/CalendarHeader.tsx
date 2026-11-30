"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { CalendarViewMode } from "../types/calendar.types";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  CheckSquare,
  Layers,
} from "lucide-react";

interface CalendarHeaderProps {
  currentDate: Date;
  viewMode: CalendarViewMode;
  onViewChange: (view: CalendarViewMode) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  includeTasks: boolean;
  onToggleTasks: () => void;
  includeEvents: boolean;
  onToggleEvents: () => void;
  category: string;
  onCategoryChange: (category: string) => void;
  onCreateEvent: () => void;
}

export function CalendarHeader({
  currentDate,
  viewMode,
  onViewChange,
  onPrev,
  onNext,
  onToday,
  includeTasks,
  onToggleTasks,
  includeEvents,
  onToggleEvents,
  category,
  onCategoryChange,
  onCreateEvent,
}: CalendarHeaderProps) {
  // Compute display title based on view mode
  const title = (() => {
    if (viewMode === "month") {
      return currentDate.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      });
    }
    if (viewMode === "week") {
      const startOfWeek = new Date(currentDate);
      startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);

      const startMonth = startOfWeek.toLocaleDateString("en-US", { month: "short" });
      const endMonth = endOfWeek.toLocaleDateString("en-US", { month: "short" });

      if (startMonth === endMonth) {
        return `${startMonth} ${startOfWeek.getDate()} – ${endOfWeek.getDate()}, ${currentDate.getFullYear()}`;
      }
      return `${startMonth} ${startOfWeek.getDate()} – ${endMonth} ${endOfWeek.getDate()}, ${currentDate.getFullYear()}`;
    }
    // Day view
    return currentDate.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  })();

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-border/60">
      {/* Left: Navigation and Title */}
      <div className="flex items-center justify-between sm:justify-start gap-2.5 sm:gap-3 min-w-0">
        <h2 className="text-base sm:text-xl font-bold tracking-tight text-foreground truncate min-w-0">
          {title}
        </h2>

        <div className="flex items-center gap-1 bg-muted/40 p-0.5 rounded-lg border border-border/60 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={onPrev}
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            aria-label="Previous date range"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={onToday}
            className="h-7 px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            Today
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={onNext}
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            aria-label="Next date range"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Right: Filters, View Toggle, Create Button */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Category Filter */}
        <div className="w-28 sm:w-32">
          <Select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label="Filter calendar by category"
          >
            <option value="all">All Categories</option>
            <option value="work">Work</option>
            <option value="meeting">Meeting</option>
            <option value="interview">Interview</option>
            <option value="learning">Learning</option>
            <option value="health">Health</option>
            <option value="personal">Personal</option>
          </Select>
        </div>

        {/* Task and Event visibility toggles */}
        <div className="hidden lg:flex items-center gap-1 border border-border/60 rounded-lg p-0.5 bg-muted/30 text-xs">
          <button
            type="button"
            onClick={onToggleTasks}
            className={`flex items-center gap-1 px-2 py-1 rounded font-medium transition-colors ${
              includeTasks
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <CheckSquare className="h-3 w-3 text-primary" />
            <span>Tasks</span>
          </button>
          <button
            type="button"
            onClick={onToggleEvents}
            className={`flex items-center gap-1 px-2 py-1 rounded font-medium transition-colors ${
              includeEvents
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <CalendarIcon className="h-3 w-3 text-indigo-500" />
            <span>Events</span>
          </button>
        </div>

        {/* View Switcher: Month, Week, Day */}
        <div className="flex items-center border border-border/80 rounded-lg p-0.5 bg-muted/40">
          <Button
            variant={viewMode === "month" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => onViewChange("month")}
            className="h-8 px-2.5 text-xs font-semibold"
          >
            Month
          </Button>
          <Button
            variant={viewMode === "week" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => onViewChange("week")}
            className="h-8 px-2.5 text-xs font-semibold"
          >
            Week
          </Button>
          <Button
            variant={viewMode === "day" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => onViewChange("day")}
            className="h-8 px-2.5 text-xs font-semibold"
          >
            Day
          </Button>
        </div>

        {/* Create Event Button */}
        <Button onClick={onCreateEvent} size="sm" className="h-8 gap-1.5 shadow-sm">
          <Plus className="h-4 w-4" />
          <span>Event</span>
        </Button>
      </div>
    </div>
  );
}
