import { z } from "zod";

export const habitFormSchema = z
  .object({
    name: z.string().trim().min(1, "Habit name is required").max(150, "Name cannot exceed 150 characters"),
    description: z.string().trim().max(1000, "Description cannot exceed 1000 characters").optional().default(""),
    category: z.string().trim().min(1, "Category is required").default("Personal"),
    icon: z.string().default("Flame"),
    color: z.string().default("#3b82f6"),
    scheduleType: z.enum(["daily", "selected_days"]).default("daily"),
    daysOfWeek: z
      .array(z.number().int().min(0).max(6))
      .min(1, "Select at least one scheduled day")
      .default([0, 1, 2, 3, 4, 5, 6]),
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().optional().default(""),
    reminderEnabled: z.boolean().default(false),
    reminderTime: z.string().optional().default("09:00"),
  })
  .refine(
    (data) => {
      if (data.endDate && data.endDate.trim() !== "") {
        return data.endDate >= data.startDate;
      }
      return true;
    },
    {
      message: "End date cannot be earlier than start date",
      path: ["endDate"],
    }
  );

export type HabitFormData = z.infer<typeof habitFormSchema>;
