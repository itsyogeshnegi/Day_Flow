import {
  IHabit,
  IHabitLog,
  IHabitStats,
  IHabitSummary,
  IHabitWithStatus,
} from "@/types";
import { CreateHabitInput, UpdateHabitInput, LogHabitInput } from "@/server/validators/habit.validator";

export class HabitApiClient {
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

  static async getHabits(params: {
    category?: string;
    archived?: "true" | "false" | "all";
    search?: string;
    date?: string;
  } = {}): Promise<IHabitWithStatus[]> {
    const query = new URLSearchParams();
    if (params.category && params.category !== "all") query.append("category", params.category);
    if (params.archived) query.append("archived", params.archived);
    if (params.search) query.append("search", params.search);
    if (params.date) query.append("date", params.date);

    return this.request<IHabitWithStatus[]>(`/api/v1/habits?${query.toString()}`);
  }

  static async getHabitById(id: string): Promise<IHabitWithStatus> {
    return this.request<IHabitWithStatus>(`/api/v1/habits/${id}`);
  }

  static async createHabit(input: CreateHabitInput): Promise<IHabit> {
    return this.request<IHabit>("/api/v1/habits", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  static async updateHabit(id: string, input: UpdateHabitInput): Promise<IHabit> {
    return this.request<IHabit>(`/api/v1/habits/${id}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  }

  static async archiveHabit(id: string): Promise<IHabit> {
    return this.request<IHabit>(`/api/v1/habits/${id}/archive`, {
      method: "POST",
    });
  }

  static async restoreHabit(id: string): Promise<IHabit> {
    return this.request<IHabit>(`/api/v1/habits/${id}/restore`, {
      method: "POST",
    });
  }

  static async deleteHabit(id: string): Promise<{ deleted: boolean }> {
    return this.request<{ deleted: boolean }>(`/api/v1/habits/${id}`, {
      method: "DELETE",
    });
  }

  static async getTodayHabits(date?: string): Promise<{
    dateKey: string;
    habits: IHabitWithStatus[];
    totalScheduled: number;
    totalCompleted: number;
    totalPending: number;
    progressPercentage: number;
  }> {
    const query = date ? `?date=${date}` : "";
    return this.request(`/api/v1/habits/today${query}`);
  }

  static async getHabitLogs(
    id: string,
    params?: { dateKey?: string; from?: string; to?: string }
  ): Promise<IHabitLog[]> {
    const query = new URLSearchParams();
    if (params?.dateKey) query.append("dateKey", params.dateKey);
    if (params?.from) query.append("from", params.from);
    if (params?.to) query.append("to", params.to);

    return this.request<IHabitLog[]>(`/api/v1/habits/${id}/logs?${query.toString()}`);
  }

  static async logHabit(
    id: string,
    input: LogHabitInput
  ): Promise<{ log: IHabitLog; stats: IHabitStats }> {
    return this.request<{ log: IHabitLog; stats: IHabitStats }>(`/api/v1/habits/${id}/logs`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  static async undoLog(
    id: string,
    dateKey: string
  ): Promise<{ success: boolean; stats: IHabitStats }> {
    return this.request<{ success: boolean; stats: IHabitStats }>(
      `/api/v1/habits/${id}/logs/${dateKey}`,
      {
        method: "DELETE",
      }
    );
  }

  static async getHabitStats(id: string): Promise<IHabitStats> {
    return this.request<IHabitStats>(`/api/v1/habits/${id}/stats`);
  }

  static async getSummary(): Promise<IHabitSummary> {
    return this.request<IHabitSummary>("/api/v1/habits/summary");
  }
}
