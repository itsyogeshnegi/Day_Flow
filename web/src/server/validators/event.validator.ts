import { z } from "zod";

export const createEventSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(250, "Title cannot exceed 250 characters"),
    description: z.string().trim().max(2000, "Description cannot exceed 2000 characters").optional().default(""),
    allDay: z.boolean().default(false),
    startAt: z.string().nullable().optional(),
    endAt: z.string().nullable().optional(),
    startDateKey: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Start date key must be YYYY-MM-DD")
      .nullable()
      .optional(),
    endDateKey: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "End date key must be YYYY-MM-DD")
      .nullable()
      .optional(),
    location: z.string().trim().max(250).optional().default(""),
    category: z.string().trim().min(1).max(50).default("work"),
    color: z.string().trim().max(50).default("#3b82f6"),
    reminderOffsetsMinutes: z
      .array(z.number().int().min(0, "Offset cannot be negative").max(43200, "Offset cannot exceed 30 days"))
      .max(10, "Cannot add more than 10 reminders")
      .default([15]),
  })
  .refine(
    (data) => {
      if (!data.allDay) {
        if (!data.startAt || !data.endAt) return false;
        return new Date(data.endAt).getTime() >= new Date(data.startAt).getTime();
      }
      return true;
    },
    {
      message: "Event end time cannot be earlier than start time",
      path: ["endAt"],
    }
  )
  .refine(
    (data) => {
      if (data.allDay) {
        const start = data.startDateKey || (data.startAt ? data.startAt.split("T")[0] : null);
        const end = data.endDateKey || (data.endAt ? data.endAt.split("T")[0] : null);
        if (!start || !end) return false;
        return end >= start;
      }
      return true;
    },
    {
      message: "All-day event end date cannot be earlier than start date",
      path: ["endDateKey"],
    }
  );

export const updateEventSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(250, "Title cannot exceed 250 characters").optional(),
    description: z.string().trim().max(2000, "Description cannot exceed 2000 characters").optional(),
    allDay: z.boolean().optional(),
    startAt: z.string().nullable().optional(),
    endAt: z.string().nullable().optional(),
    startDateKey: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Start date key must be YYYY-MM-DD")
      .nullable()
      .optional(),
    endDateKey: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "End date key must be YYYY-MM-DD")
      .nullable()
      .optional(),
    location: z.string().trim().max(250).optional(),
    category: z.string().trim().min(1).max(50).optional(),
    color: z.string().trim().max(50).optional(),
    reminderOffsetsMinutes: z
      .array(z.number().int().min(0).max(43200))
      .max(10)
      .optional(),
  })
  .refine(
    (data) => {
      if (data.startAt && data.endAt) {
        return new Date(data.endAt).getTime() >= new Date(data.startAt).getTime();
      }
      return true;
    },
    {
      message: "Event end time cannot be earlier than start time",
      path: ["endAt"],
    }
  )
  .refine(
    (data) => {
      if (data.startDateKey && data.endDateKey) {
        return data.endDateKey >= data.startDateKey;
      }
      return true;
    },
    {
      message: "All-day event end date cannot be earlier than start date",
      path: ["endDateKey"],
    }
  );

export const eventQuerySchema = z.object({
  start: z.string().optional(),
  end: z.string().optional(),
  category: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type CreateEventInput = z.input<typeof createEventSchema>;
export type UpdateEventInput = z.input<typeof updateEventSchema>;
export type EventQueryParams = z.infer<typeof eventQuerySchema>;
