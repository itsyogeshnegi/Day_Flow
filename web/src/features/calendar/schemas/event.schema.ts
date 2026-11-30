import { z } from "zod";

export const eventFormSchema = z
  .object({
    title: z.string().trim().min(1, "Event title is required").max(250, "Title cannot exceed 250 characters"),
    description: z.string().trim().max(2000, "Description cannot exceed 2000 characters").optional().default(""),
    allDay: z.boolean().default(false),
    startDate: z.string().min(1, "Start date is required"),
    startTime: z.string().optional().default("09:00"),
    endDate: z.string().min(1, "End date is required"),
    endTime: z.string().optional().default("10:00"),
    location: z.string().trim().max(250).optional().default(""),
    category: z.string().trim().min(1).default("work"),
    color: z.string().trim().default("#3b82f6"),
    reminderOffsets: z.array(z.number()).default([15]),
  })
  .refine(
    (data) => {
      if (!data.allDay) {
        const start = new Date(`${data.startDate}T${data.startTime || "00:00"}:00`);
        const end = new Date(`${data.endDate}T${data.endTime || "00:00"}:00`);
        return end.getTime() >= start.getTime();
      }
      return data.endDate >= data.startDate;
    },
    {
      message: "Event end time cannot be earlier than start time",
      path: ["endTime"],
    }
  );

export type EventFormData = z.infer<typeof eventFormSchema>;
