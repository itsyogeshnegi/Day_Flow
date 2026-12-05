"use server";

import { CalendarService } from "@/server/services/calendar.service";
import { EventRepository } from "@/server/repositories/event.repository";
import { calendarQuerySchema } from "@/server/validators/calendar.validator";
import {
  createEventSchema,
  updateEventSchema,
  eventQuerySchema,
  CreateEventInput,
  UpdateEventInput,
} from "@/server/validators/event.validator";
import { requireAuthUser, serialize } from "./_action-utils";
import { bumpDomainVersion, stableCacheKey, withVersionedCache } from "@/server/cache/redis";

export async function getCalendarFeedAction(params: {
  from: string;
  to: string;
  timezone?: string;
  includeTasks?: boolean;
  includeEvents?: boolean;
  category?: string;
}) {
  const user = await requireAuthUser();
  const parsed = calendarQuerySchema.safeParse({
    from: params.from,
    to: params.to,
    timezone: params.timezone || "Asia/Kolkata",
    includeTasks: params.includeTasks !== undefined ? String(params.includeTasks) : undefined,
    includeEvents: params.includeEvents !== undefined ? String(params.includeEvents) : undefined,
    category: params.category && params.category !== "all" ? params.category : undefined,
  });
  if (!parsed.success) {
    throw new Error("Invalid calendar query parameters");
  }
  const key = stableCacheKey("calendar:feed", parsed.data as Record<string, unknown>);
  return withVersionedCache(user.userId, "calendar", key, async () => {
    const entries = await CalendarService.getCalendarFeed(user.userId, parsed.data);
    return serialize(entries);
  });
}

export async function getEventsAction(start?: string, end?: string, category?: string) {
  const user = await requireAuthUser();
  const parsed = eventQuerySchema.safeParse({
    start: start || undefined,
    end: end || undefined,
    category: category || undefined,
    page: "1",
    limit: "50",
  });
  if (!parsed.success) {
    throw new Error("Invalid event query parameters");
  }
  const key = stableCacheKey("calendar:events", parsed.data as Record<string, unknown>);
  return withVersionedCache(user.userId, "calendar", key, async () => {
    const events = await EventRepository.findEvents(
      user.userId,
      parsed.data.start,
      parsed.data.end,
      parsed.data.category
    );
    return serialize(events);
  });
}

export async function getEventByIdAction(id: string) {
  const user = await requireAuthUser();
  const event = await EventRepository.findById(user.userId, id);
  if (!event) throw new Error("Event not found");
  return serialize(event);
}

export async function createEventAction(input: CreateEventInput) {
  const user = await requireAuthUser();
  const parsed = createEventSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const event = await EventRepository.createEvent(user.userId, parsed.data);
  await bumpDomainVersion(user.userId, "calendar");
  return serialize(event);
}

export async function updateEventAction(id: string, input: UpdateEventInput) {
  const user = await requireAuthUser();
  const parsed = updateEventSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const updated = await EventRepository.updateEvent(user.userId, id, parsed.data);
  if (!updated) throw new Error("Event not found");
  await bumpDomainVersion(user.userId, "calendar");
  return serialize(updated);
}

export async function deleteEventAction(id: string) {
  const user = await requireAuthUser();
  const deleted = await EventRepository.deleteEvent(user.userId, id);
  if (!deleted) throw new Error("Event not found");
  await bumpDomainVersion(user.userId, "calendar");
  return { deleted: true };
}
