import { EventRepository } from "../repositories/event.repository";
import { TaskRepository } from "../repositories/task.repository";
import { ICalendarEntry } from "@/types";
import { CalendarQueryParams } from "../validators/calendar.validator";

export class CalendarService {
  static async getCalendarFeed(
    userId: string,
    params: CalendarQueryParams
  ): Promise<ICalendarEntry[]> {
    const { from, to, includeTasks = true, includeEvents = true, category } = params;

    const fromKey = from.split("T")[0];
    const toKey = to.split("T")[0];

    const entries: ICalendarEntry[] = [];

    // 1. Fetch Events
    if (includeEvents) {
      const events = await EventRepository.findEvents(userId, from, to, category);
      for (const e of events) {
        entries.push({
          _id: e._id,
          id: `event_${e._id}`,
          type: "event",
          sourceType: "event",
          sourceId: e._id,
          title: e.title,
          description: e.description,
          startAt: e.startAt || null,
          endAt: e.endAt || null,
          allDay: e.allDay,
          dateKey: e.startDateKey || (e.startAt ? e.startAt.split("T")[0] : null),
          startDateKey: e.startDateKey,
          endDateKey: e.endDateKey,
          location: e.location,
          category: e.category,
          color: e.color || "#3b82f6",
          reminderOffsetsMinutes: e.reminderOffsetsMinutes,
          isCompleted: false,
        });
      }
    }

    // 2. Fetch Tasks
    if (includeTasks) {
      const taskResult = await TaskRepository.findTasks(userId, {
        status: "all",
        from: fromKey,
        to: toKey,
        category: category,
        limit: 200,
        page: 1,
        sortBy: "createdAt",
        sortOrder: "desc",
        timezone: params.timezone || "Asia/Kolkata",
        view: "all",
      });

      for (const t of taskResult.tasks) {
        // Exclude cancelled tasks from active calendar schedule
        if (t.status === "cancelled") continue;

        const isCompleted = t.status === "completed";
        const hasTime = !!t.scheduledStartAt || !!t.dueAt;
        const allDay = !hasTime && !!t.dueDateKey;
        const dateKey = t.dueDateKey || (t.dueAt ? t.dueAt.split("T")[0] : null);

        // Color mapping according to priority
        const priorityColors: Record<string, string> = {
          urgent: "#ef4444",
          high: "#f59e0b",
          medium: "#3b82f6",
          low: "#10b981",
        };

        entries.push({
          _id: `task_${t._id}`,
          id: `task_${t._id}`,
          type: "task",
          sourceType: "task",
          sourceId: t._id,
          taskId: t._id,
          title: t.title,
          description: t.description,
          startAt: t.scheduledStartAt || t.dueAt || null,
          endAt: t.scheduledEndAt || t.dueAt || null,
          allDay,
          dateKey,
          startDateKey: t.dueDateKey || (t.scheduledStartAt ? t.scheduledStartAt.split("T")[0] : null),
          endDateKey: t.dueDateKey || (t.scheduledEndAt ? t.scheduledEndAt.split("T")[0] : null),
          dueDateKey: t.dueDateKey,
          category: t.category,
          color: priorityColors[t.priority] || "#6366f1",
          priority: t.priority,
          status: t.status,
          isCompleted,
        });
      }
    }

    // Sort entries chronologically
    return entries.sort((a, b) => {
      const timeA = a.startAt ? new Date(a.startAt).getTime() : a.dateKey ? new Date(a.dateKey).getTime() : 0;
      const timeB = b.startAt ? new Date(b.startAt).getTime() : b.dateKey ? new Date(b.dateKey).getTime() : 0;
      return timeA - timeB;
    });
  }
}
