import { z } from "zod";

export const calendarQuerySchema = z.object({
  from: z.string().min(1, "'from' date parameter is required"),
  to: z.string().min(1, "'to' date parameter is required"),
  timezone: z.string().default("Asia/Kolkata"),
  includeTasks: z
    .string()
    .optional()
    .transform((val) => val !== "false"),
  includeEvents: z
    .string()
    .optional()
    .transform((val) => val !== "false"),
  category: z.string().optional(),
});

export type CalendarQueryParams = z.infer<typeof calendarQuerySchema>;
