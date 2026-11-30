import {
  IHabit,
  IHabitLog,
  IHabitScheduleConfig,
  IHabitStats,
  IHabitSummary,
  IHabitWithStatus,
} from "@/types";

export type {
  IHabit,
  IHabitLog,
  IHabitScheduleConfig,
  IHabitStats,
  IHabitSummary,
  IHabitWithStatus,
};

export type HabitTab = "today" | "weekly" | "all" | "archived";

export interface HabitFilterState {
  tab: HabitTab;
  category: string;
  search: string;
}
