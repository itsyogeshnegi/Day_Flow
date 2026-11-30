import { ITask, ITaskSummary, IPaginationMeta } from "@/types";
import { CreateTaskInput, UpdateTaskInput, SubtaskUpdateInput } from "@/server/validators/task.validator";

export interface GetTasksResponse {
  tasks: ITask[];
  pagination: IPaginationMeta;
}

export class TaskApiClient {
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

  static async getTasks(params: Record<string, string | number | undefined> = {}): Promise<GetTasksResponse> {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== "" && val !== "all") {
        query.append(key, String(val));
      }
    });

    const res = await fetch(`/api/v1/tasks?${query.toString()}`);
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || "Failed to fetch tasks");
    }

    return {
      tasks: json.data || [],
      pagination: json.meta || {
        page: 1,
        limit: 20,
        total: json.data?.length || 0,
        totalPages: 1,
      },
    };
  }

  static async getTaskById(taskId: string): Promise<ITask> {
    return this.request<ITask>(`/api/v1/tasks/${taskId}`);
  }

  static async createTask(input: CreateTaskInput): Promise<ITask> {
    return this.request<ITask>("/api/v1/tasks", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  static async updateTask(taskId: string, input: UpdateTaskInput): Promise<ITask> {
    return this.request<ITask>(`/api/v1/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  }

  static async deleteTask(taskId: string): Promise<{ deleted: boolean }> {
    return this.request<{ deleted: boolean }>(`/api/v1/tasks/${taskId}`, {
      method: "DELETE",
    });
  }

  static async completeTask(taskId: string): Promise<ITask> {
    return this.request<ITask>(`/api/v1/tasks/${taskId}/complete`, {
      method: "POST",
    });
  }

  static async reopenTask(taskId: string): Promise<ITask> {
    return this.request<ITask>(`/api/v1/tasks/${taskId}/reopen`, {
      method: "POST",
    });
  }

  static async updateSubtask(
    taskId: string,
    subtaskId: string,
    input: SubtaskUpdateInput
  ): Promise<ITask> {
    return this.request<ITask>(`/api/v1/tasks/${taskId}/subtasks/${subtaskId}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  }

  static async getTaskSummary(timezone = "Asia/Kolkata"): Promise<ITaskSummary> {
    return this.request<ITaskSummary>(`/api/v1/tasks/summary?timezone=${encodeURIComponent(timezone)}`);
  }
}
