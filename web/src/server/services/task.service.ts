import { TaskRepository, TaskListResult } from "../repositories/task.repository";
import {
  CreateTaskInput,
  UpdateTaskInput,
  TaskQueryParams,
  SubtaskUpdateInput,
} from "../validators/task.validator";
import { ITask, ITaskSummary } from "@/types";

export class TaskService {
  static async listTasks(
    userId: string,
    filters: Partial<TaskQueryParams> = {}
  ): Promise<TaskListResult> {
    const fullFilters: TaskQueryParams = {
      view: filters.view || "all",
      sortBy: filters.sortBy || "createdAt",
      sortOrder: filters.sortOrder || "desc",
      page: filters.page || 1,
      limit: filters.limit || 20,
      timezone: filters.timezone || "Asia/Kolkata",
      status: filters.status,
      priority: filters.priority,
      category: filters.category,
      tag: filters.tag,
      search: filters.search,
      from: filters.from,
      to: filters.to,
    };
    return TaskRepository.findTasks(userId, fullFilters);
  }

  static async getTaskById(userId: string, taskId: string): Promise<ITask | null> {
    return TaskRepository.findById(userId, taskId);
  }

  static async createTask(userId: string, input: CreateTaskInput): Promise<ITask> {
    return TaskRepository.createTask(userId, input);
  }

  static async updateTask(
    userId: string,
    taskId: string,
    input: UpdateTaskInput
  ): Promise<ITask | null> {
    return TaskRepository.updateTask(userId, taskId, input);
  }

  /**
   * Completes a task idempotently.
   * If task is already completed, does not alter completedAt.
   */
  static async completeTask(userId: string, taskId: string): Promise<ITask | null> {
    const existing = await TaskRepository.findById(userId, taskId);
    if (!existing) return null;

    if (existing.status === "completed") {
      // Idempotent: already completed, return existing without re-stamping completedAt
      return existing;
    }

    return TaskRepository.updateTask(userId, taskId, {
      status: "completed",
      completedAt: new Date().toISOString(),
    });
  }

  /**
   * Reopens a completed task.
   * Changes status back to 'todo' and clears completedAt.
   */
  static async reopenTask(userId: string, taskId: string): Promise<ITask | null> {
    const existing = await TaskRepository.findById(userId, taskId);
    if (!existing) return null;

    return TaskRepository.updateTask(userId, taskId, {
      status: "todo",
      completedAt: null,
    });
  }

  static async updateSubtask(
    userId: string,
    taskId: string,
    subtaskId: string,
    input: SubtaskUpdateInput
  ): Promise<ITask | null> {
    return TaskRepository.updateSubtask(userId, taskId, subtaskId, input);
  }

  static async deleteTask(userId: string, taskId: string): Promise<boolean> {
    return TaskRepository.deleteTask(userId, taskId);
  }

  static async getTaskSummary(
    userId: string,
    timezone = "Asia/Kolkata"
  ): Promise<ITaskSummary> {
    return TaskRepository.getTaskSummary(userId, timezone);
  }
}
