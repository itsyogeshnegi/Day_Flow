import { ICalendarEntry, IEvent } from "@/types";
import { CreateEventInput, UpdateEventInput } from "@/server/validators/event.validator";
import {
  getCalendarFeedAction,
  getEventsAction,
  getEventByIdAction,
  createEventAction,
  updateEventAction,
  deleteEventAction,
} from "@/app/actions/calendar.actions";

export class CalendarApiClient {
  static async getCalendarFeed(params: {
    from: string;
    to: string;
    timezone?: string;
    includeTasks?: boolean;
    includeEvents?: boolean;
    category?: string;
  }): Promise<ICalendarEntry[]> {
    return getCalendarFeedAction(params);
  }

  static async getEvents(start?: string, end?: string): Promise<IEvent[]> {
    return getEventsAction(start, end);
  }

  static async getEventById(id: string): Promise<IEvent> {
    return getEventByIdAction(id);
  }

  static async createEvent(input: CreateEventInput): Promise<IEvent> {
    return createEventAction(input);
  }

  static async updateEvent(id: string, input: UpdateEventInput): Promise<IEvent> {
    return updateEventAction(id, input);
  }

  static async deleteEvent(id: string): Promise<{ deleted: boolean }> {
    return deleteEventAction(id);
  }
}
