import { z } from "zod";

export const taskFormSchema = z
  .object({
    title: z.string().trim().min(1, "Task title is required").max(250, "Title cannot exceed 250 characters"),
    description: z.string().trim().max(2000, "Description cannot exceed 2000 characters").optional().default(""),
    priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
    status: z.enum(["todo", "in_progress", "completed", "cancelled"]).default("todo"),
    category: z.string().trim().min(1, "Category is required").default("work"),
    tags: z.array(z.string().trim().max(30)).max(20).default([]),
    dueDate: z.string().optional().default(""),
    dueTime: z.string().optional().default(""),
    scheduledStartAt: z.string().optional().default(""),
    scheduledEndAt: z.string().optional().default(""),
    subtasks: z
      .array(
        z.object({
          _id: z.string().optional(),
          title: z.string().trim().min(1, "Subtask title is required").max(200),
          isCompleted: z.boolean().default(false),
        })
      )
      .default([]),
  })
  .refine(
    (data) => {
      if (data.scheduledStartAt && data.scheduledEndAt) {
        return new Date(data.scheduledEndAt).getTime() >= new Date(data.scheduledStartAt).getTime();
      }
      return true;
    },
    {
      message: "Scheduled end time cannot be earlier than start time",
      path: ["scheduledEndAt"],
    }
  );

export type TaskFormData = z.infer<typeof taskFormSchema>;
