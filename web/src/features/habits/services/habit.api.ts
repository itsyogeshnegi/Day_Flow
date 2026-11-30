import {
  IHabit,
  IHabitLog,
  IHabitStats,
  IHabitSummary,
  IHabitWithStatus,
} from "@/types";
import { CreateHabitInput, UpdateHabitInput, LogHabitInput } from "@/server/validators/habit.validator";
import {
  getHabitsAction,
  getHabitByIdAction,
  createHabitAction,
  updateHabitAction,
  archiveHabitAction,
  restoreHabitAction,
  deleteHabitAction,
  getTodayHabitsAction,
  getHabitLogsAction,
  logHabitAction,
  undoHabitLogAction,
  getHabitStatsAction,
  getHabitSummaryAction,
} from "@/app/actions/habit.actions";

export class HabitApiClient {
  static async getHabits(params: {
    category?: string;
    archived?: "true" | "false" | "all";
    search?: string;
    date?: string;
  } = {}): Promise<IHabitWithStatus[]> {
    return getHabitsAction(params);
  }

  static async getHabitById(id: string): Promise<IHabitWithStatus> {
    return getHabitByIdAction(id);
  }

  static async createHabit(input: CreateHabitInput): Promise<IHabit> {
    return createHabitAction(input);
  }

  static async updateHabit(id: string, input: UpdateHabitInput): Promise<IHabit> {
    return updateHabitAction(id, input);
  }

  static async archiveHabit(id: string): Promise<IHabit> {
    return archiveHabitAction(id);
  }

  static async restoreHabit(id: string): Promise<IHabit> {
    return restoreHabitAction(id);
  }

  static async deleteHabit(id: string): Promise<{ deleted: boolean }> {
    return deleteHabitAction(id);
  }

  static async getTodayHabits(date?: string): Promise<{
    dateKey: string;
    habits: IHabitWithStatus[];
    totalScheduled: number;
    totalCompleted: number;
    totalPending: number;
    progressPercentage: number;
  }> {
    return getTodayHabitsAction(date);
  }

  static async getHabitLogs(
    id: string,
    params?: { dateKey?: string; from?: string; to?: string }
  ): Promise<IHabitLog[]> {
    return getHabitLogsAction(id, params);
  }

  static async logHabit(
    id: string,
    input: LogHabitInput
  ): Promise<{ log: IHabitLog; stats: IHabitStats }> {
    return logHabitAction(id, input);
  }

  static async undoLog(
    id: string,
    dateKey: string
  ): Promise<{ success: boolean; stats: IHabitStats }> {
    return undoHabitLogAction(id, dateKey);
  }

  static async getHabitStats(id: string): Promise<IHabitStats> {
    return getHabitStatsAction(id);
  }

  static async getSummary(): Promise<IHabitSummary> {
    return getHabitSummaryAction();
  }
}
