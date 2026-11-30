import { IEvent, ICalendarEntry } from "@/types";

export type { IEvent, ICalendarEntry };

export type CalendarViewMode = "month" | "week" | "day";

export interface CalendarFilterState {
  viewMode: CalendarViewMode;
  includeTasks: boolean;
  includeEvents: boolean;
  category: string;
  selectedDate: Date;
}
