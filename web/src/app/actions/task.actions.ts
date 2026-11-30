"use server";

import { TaskService } from "@/server/services/task.service";
import {
  createTaskSchema,
  updateTaskSchema,
  taskQuerySchema,
  subtaskUpdateSchema,
  CreateTaskInput,
  UpdateTaskInput,
  SubtaskUpdateInput,
} from "@/server/validators/task.validator";
import { checkRateLimit } from "@/server/utils/rate-limit";
import { requireAuthUser, serialize } from "./_action-utils";

export async function getTasksAction(params: Record<string, any> = {}) {
  const user = await requireAuthUser();
  const parsed = taskQuerySchema.safeParse({
    search: params.search || undefined,
    status: params.status || undefined,
    priority: params.priority || undefined,
    category: params.category || undefined,
    tag: params.tag || undefined,
    view: params.view || "all",
    from: params.from || undefined,
    to: params.to || undefined,
    sortBy: params.sortBy || "createdAt",
    sortOrder: params.sortOrder || "desc",
    page: params.page !== undefined ? String(params.page) : "1",
    limit: params.limit !== undefined ? String(params.limit) : "20",
    timezone: params.timezone || "Asia/Kolkata",
  });
  if (!parsed.success) {
    throw new Error("Invalid query parameters");
  }
  const result = await TaskService.listTasks(user.userId, parsed.data);
  return serialize({ tasks: result.tasks, pagination: result.pagination });
}

export async function getTaskByIdAction(taskId: string) {
  const user = await requireAuthUser();
  const task = await TaskService.getTaskById(user.userId, taskId);
  if (!task) throw new Error("Task not found");
  return serialize(task);
}

export async function createTaskAction(input: CreateTaskInput) {
  const user = await requireAuthUser();
  const rateLimit = checkRateLimit(`${user.userId}:create_task`, 120, 60 * 1000);
  if (!rateLimit.success) {
    throw new Error("Rate limit exceeded. Please slow down.");
  }
  const parsed = createTaskSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const created = await TaskService.createTask(user.userId, parsed.data);
  return serialize(created);
}

export async function updateTaskAction(taskId: string, input: UpdateTaskInput) {
  const user = await requireAuthUser();
  const parsed = updateTaskSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const updated = await TaskService.updateTask(user.userId, taskId, parsed.data);
  if (!updated) throw new Error("Task not found");
  return serialize(updated);
}

export async function deleteTaskAction(taskId: string) {
  const user = await requireAuthUser();
  const deleted = await TaskService.deleteTask(user.userId, taskId);
  if (!deleted) throw new Error("Task not found");
  return { deleted: true };
}

export async function completeTaskAction(taskId: string) {
  const user = await requireAuthUser();
  const task = await TaskService.completeTask(user.userId, taskId);
  if (!task) throw new Error("Task not found");
  return serialize(task);
}

export async function reopenTaskAction(taskId: string) {
  const user = await requireAuthUser();
  const task = await TaskService.reopenTask(user.userId, taskId);
  if (!task) throw new Error("Task not found");
  return serialize(task);
}

export async function updateSubtaskAction(
  taskId: string,
  subtaskId: string,
  input: SubtaskUpdateInput
) {
  const user = await requireAuthUser();
  const parsed = subtaskUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const updated = await TaskService.updateSubtask(user.userId, taskId, subtaskId, parsed.data);
  if (!updated) throw new Error("Task or subtask not found");
  return serialize(updated);
}

export async function getTaskSummaryAction(timezone = "Asia/Kolkata") {
  const user = await requireAuthUser();
  const summary = await TaskService.getTaskSummary(user.userId, timezone);
  return serialize(summary);
}
