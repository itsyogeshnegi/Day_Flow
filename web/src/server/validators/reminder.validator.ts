import { z } from "zod";

export const dueRemindersQuerySchema = z.object({
  now: z.string().datetime().optional(),
});

export type DueRemindersQueryParams = z.infer<typeof dueRemindersQuerySchema>;
