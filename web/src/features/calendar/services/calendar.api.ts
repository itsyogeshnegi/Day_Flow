import { ICalendarEntry, IEvent } from "@/types";
import { CreateEventInput, UpdateEventInput } from "@/server/validators/event.validator";

export class CalendarApiClient {
  private static async request<T>(url: string, options: RequestInit = {}): Promise<T> {
    const res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || `Request failed with status ${res.status}`);
    }

    return data.data as T;
  }

  static async getCalendarFeed(params: {
    from: string;
    to: string;
    timezone?: string;
    includeTasks?: boolean;
    includeEvents?: boolean;
    category?: string;
  }): Promise<ICalendarEntry[]> {
    const query = new URLSearchParams();
    query.append("from", params.from);
    query.append("to", params.to);
    if (params.timezone) query.append("timezone", params.timezone);
    if (params.includeTasks !== undefined) query.append("includeTasks", String(params.includeTasks));
    if (params.includeEvents !== undefined) query.append("includeEvents", String(params.includeEvents));
    if (params.category && params.category !== "all") query.append("category", params.category);

    return this.request<ICalendarEntry[]>(`/api/v1/calendar?${query.toString()}`);
  }

  static async getEvents(start?: string, end?: string): Promise<IEvent[]> {
    const query = new URLSearchParams();
    if (start) query.append("start", start);
    if (end) query.append("end", end);
    return this.request<IEvent[]>(`/api/v1/events?${query.toString()}`);
  }

  static async getEventById(id: string): Promise<IEvent> {
    return this.request<IEvent>(`/api/v1/events/${id}`);
  }

  static async createEvent(input: CreateEventInput): Promise<IEvent> {
    return this.request<IEvent>("/api/v1/events", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  static async updateEvent(id: string, input: UpdateEventInput): Promise<IEvent> {
    return this.request<IEvent>(`/api/v1/events/${id}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  }

  static async deleteEvent(id: string): Promise<{ deleted: boolean }> {
    return this.request<{ deleted: boolean }>(`/api/v1/events/${id}`, {
      method: "DELETE",
    });
  }
}
