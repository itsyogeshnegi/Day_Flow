"use client";

import React, { useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  CalendarHeader,
  MonthView,
  CalendarViewMode,
  useCalendar,
  ICalendarEntry,
  IEvent,
  CalendarApiClient,
} from "@/features/calendar";
import { ITask, TaskApiClient } from "@/features/tasks";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";

const WeekView = dynamic(
  () => import("@/features/calendar/components/WeekView").then((m) => m.WeekView),
  { ssr: false, loading: () => <Skeleton className="h-[540px] w-full rounded-2xl" /> }
);
const DayView = dynamic(
  () => import("@/features/calendar/components/DayView").then((m) => m.DayView),
  { ssr: false, loading: () => <Skeleton className="h-[540px] w-full rounded-2xl" /> }
);
const EventDialog = dynamic(
  () => import("@/features/calendar/components/EventDialog").then((m) => m.EventDialog),
  { ssr: false }
);
const EventDetailDialog = dynamic(
  () => import("@/features/calendar/components/EventDetailDialog").then((m) => m.EventDetailDialog),
  { ssr: false }
);
const EventDeleteDialog = dynamic(
  () => import("@/features/calendar/components/EventDeleteDialog").then((m) => m.EventDeleteDialog),
  { ssr: false }
);
const TaskDialog = dynamic(
  () => import("@/features/tasks/components/TaskDialog").then((m) => m.TaskDialog),
  { ssr: false }
);

export default function CalendarPage() {
  const router = useRouter();

  // Navigation and Filter States
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [viewMode, setViewMode] = useState<CalendarViewMode>("month");
  const [category, setCategory] = useState<string>("all");
  const [includeTasks, setIncludeTasks] = useState<boolean>(true);
  const [includeEvents, setIncludeEvents] = useState<boolean>(true);

  // Dialog States
  const [isEventDialogOpen, setIsEventDialogOpen] = useState(false);
  const [eventToEdit, setEventToEdit] = useState<IEvent | null>(null);
  const [defaultSlotDate, setDefaultSlotDate] = useState<string>("");
  const [defaultSlotTime, setDefaultSlotTime] = useState<string>("");

  const [detailEntry, setDetailEntry] = useState<ICalendarEntry | null>(null);
  const [deleteEntry, setDeleteEntry] = useState<ICalendarEntry | null>(null);

  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<ITask | null>(null);

  // Calculate Date Bounds for Calendar Query
  const { from, to } = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    if (viewMode === "month") {
      // Buffer by 7 days before and after
      const start = new Date(year, month, 1);
      start.setDate(start.getDate() - 7);
      const end = new Date(year, month + 1, 0);
      end.setDate(end.getDate() + 14);

      return {
        from: start.toISOString().split("T")[0],
        to: end.toISOString().split("T")[0],
      };
    } else if (viewMode === "week") {
      const start = new Date(currentDate);
      start.setDate(currentDate.getDate() - currentDate.getDay() - 1);
      const end = new Date(start);
      end.setDate(start.getDate() + 9);

      return {
        from: start.toISOString().split("T")[0],
        to: end.toISOString().split("T")[0],
      };
    } else {
      // Day view: 1 day buffer
      const start = new Date(currentDate);
      start.setDate(currentDate.getDate() - 1);
      const end = new Date(currentDate);
      end.setDate(currentDate.getDate() + 1);

      return {
        from: start.toISOString().split("T")[0],
        to: end.toISOString().split("T")[0],
      };
    }
  }, [currentDate, viewMode]);

  // Query Calendar Data
  const {
    data: entries = [],
    isLoading,
    isError,
  } = useCalendar({
    from,
    to,
    includeTasks,
    includeEvents,
    category,
  });

  // Navigation Handlers
  const handlePrev = () => {
    const d = new Date(currentDate);
    if (viewMode === "month") {
      d.setMonth(d.getMonth() - 1);
    } else if (viewMode === "week") {
      d.setDate(d.getDate() - 7);
    } else {
      d.setDate(d.getDate() - 1);
    }
    setCurrentDate(d);
  };

  const handleNext = () => {
    const d = new Date(currentDate);
    if (viewMode === "month") {
      d.setMonth(d.getMonth() + 1);
    } else if (viewMode === "week") {
      d.setDate(d.getDate() + 7);
    } else {
      d.setDate(d.getDate() + 1);
    }
    setCurrentDate(d);
  };

  const handleToday = () => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDate(now);
  };

  // Open Event Dialog for New Event
  const handleOpenCreateEvent = (dateStr?: string, timeStr?: string) => {
    setEventToEdit(null);
    setDefaultSlotDate(dateStr || currentDate.toISOString().split("T")[0]);
    setDefaultSlotTime(timeStr || "09:00");
    setIsEventDialogOpen(true);
  };

  // Handle Editing from Detail View
  const handleEditEntry = async (entry: ICalendarEntry) => {
    if (entry.type === "event") {
      try {
        const fullEvent = await CalendarApiClient.getEventById(entry._id);
        setEventToEdit(fullEvent);
        setIsEventDialogOpen(true);
      } catch {
        // Fallback to partial event
        setEventToEdit({
          _id: entry._id,
          userId: "current",
          title: entry.title,
          description: entry.description,
          allDay: entry.allDay || false,
          startDateKey: entry.startDateKey,
          endDateKey: entry.endDateKey,
          startAt: entry.startAt || "",
          endAt: entry.endAt || "",
          location: entry.location,
          category: entry.category,
          color: entry.color,
          reminderOffsetsMinutes: entry.reminderOffsetsMinutes || [15],
          createdAt: "",
          updatedAt: "",
        });
        setIsEventDialogOpen(true);
      }
    }
  };

  // Handle Opening Task
  const handleOpenTask = async (taskId: string) => {
    try {
      const task = await TaskApiClient.getTaskById(taskId);
      setTaskToEdit(task);
      setIsTaskDialogOpen(true);
    } catch {
      router.push("/tasks");
    }
  };

  // Handle Slot Click in Week or Day View
  const handleSelectSlot = (dateKey: string, hour: number) => {
    const timeStr = `${String(hour).padStart(2, "0")}:00`;
    handleOpenCreateEvent(dateKey, timeStr);
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-5rem)] min-h-[500px] space-y-3">
      {/* Calendar Header with Navigation and Filters */}
      <CalendarHeader
        currentDate={currentDate}
        viewMode={viewMode}
        onViewChange={setViewMode}
        onPrev={handlePrev}
        onNext={handleNext}
        onToday={handleToday}
        includeTasks={includeTasks}
        onToggleTasks={() => setIncludeTasks(!includeTasks)}
        includeEvents={includeEvents}
        onToggleEvents={() => setIncludeEvents(!includeEvents)}
        category={category}
        onCategoryChange={setCategory}
        onCreateEvent={() => handleOpenCreateEvent()}
      />

      {/* Main Calendar View Area */}
      <div className="flex-1 min-h-0 relative overflow-y-auto">
        {isLoading && (
          <div className="absolute top-2 right-4 z-30 bg-background/80 backdrop-blur-xs px-2.5 py-1 rounded-md text-[11px] font-medium text-muted-foreground border border-border shadow-xs animate-pulse">
            Syncing calendar...
          </div>
        )}

        {viewMode === "month" && (
          <MonthView
            currentDate={currentDate}
            selectedDate={selectedDate}
            entries={entries}
            onSelectDate={(d) => {
              setSelectedDate(d);
              setCurrentDate(d);
            }}
            onSelectEntry={(entry) => setDetailEntry(entry)}
            onQuickAdd={(dateStr) => handleOpenCreateEvent(dateStr)}
          />
        )}

        {viewMode === "week" && (
          <WeekView
            currentDate={currentDate}
            selectedDate={selectedDate}
            entries={entries}
            onSelectDate={(d: Date) => {
              setSelectedDate(d);
              setCurrentDate(d);
            }}
            onSelectEntry={(entry: ICalendarEntry) => setDetailEntry(entry)}
            onSelectSlot={handleSelectSlot}
          />
        )}

        {viewMode === "day" && (
          <DayView
            currentDate={currentDate}
            entries={entries}
            onSelectEntry={(entry: ICalendarEntry) => setDetailEntry(entry)}
            onSelectSlot={handleSelectSlot}
          />
        )}
      </div>

      {/* Create / Edit Event Dialog */}
      <EventDialog
        open={isEventDialogOpen}
        onOpenChange={setIsEventDialogOpen}
        eventToEdit={eventToEdit}
        defaultDate={defaultSlotDate}
        defaultTime={defaultSlotTime}
      />

      {/* Event / Task Detail Dialog */}
      <EventDetailDialog
        open={!!detailEntry}
        onOpenChange={(open: boolean) => !open && setDetailEntry(null)}
        entry={detailEntry}
        onEdit={handleEditEntry}
        onDelete={(entry: ICalendarEntry) => setDeleteEntry(entry)}
        onOpenTask={handleOpenTask}
      />

      {/* Event Delete Confirmation Dialog */}
      <EventDeleteDialog
        open={!!deleteEntry}
        onOpenChange={(open: boolean) => !open && setDeleteEntry(null)}
        event={deleteEntry}
      />

      {/* Task Dialog for editing task when clicked from calendar */}
      <TaskDialog
        open={isTaskDialogOpen}
        onOpenChange={setIsTaskDialogOpen}
        taskToEdit={taskToEdit}
      />
    </div>
  );
}
