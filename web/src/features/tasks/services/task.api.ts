import { ITask, ITaskSummary, IPaginationMeta } from "@/types";
import { CreateTaskInput, UpdateTaskInput, SubtaskUpdateInput } from "@/server/validators/task.validator";
import {
  getTasksAction,
  getTaskByIdAction,
  createTaskAction,
  updateTaskAction,
  deleteTaskAction,
  completeTaskAction,
  reopenTaskAction,
  updateSubtaskAction,
  getTaskSummaryAction,
} from "@/app/actions/task.actions";

export interface GetTasksResponse {
  tasks: ITask[];
  pagination: IPaginationMeta;
}

export class TaskApiClient {
  static async getTasks(params: Record<string, string | number | undefined> = {}): Promise<GetTasksResponse> {
    return getTasksAction(params);
  }

  static async getTaskById(taskId: string): Promise<ITask> {
    return getTaskByIdAction(taskId);
  }

  static async createTask(input: CreateTaskInput): Promise<ITask> {
    return createTaskAction(input);
  }

  static async updateTask(taskId: string, input: UpdateTaskInput): Promise<ITask> {
    return updateTaskAction(taskId, input);
  }

  static async deleteTask(taskId: string): Promise<{ deleted: boolean }> {
    return deleteTaskAction(taskId);
  }

  static async completeTask(taskId: string): Promise<ITask> {
    return completeTaskAction(taskId);
  }

  static async reopenTask(taskId: string): Promise<ITask> {
    return reopenTaskAction(taskId);
  }

  static async updateSubtask(
    taskId: string,
    subtaskId: string,
    input: SubtaskUpdateInput
  ): Promise<ITask> {
    return updateSubtaskAction(taskId, subtaskId, input);
  }

  static async getTaskSummary(timezone = "Asia/Kolkata"): Promise<ITaskSummary> {
    return getTaskSummaryAction(timezone);
  }
}
