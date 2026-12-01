import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { TaskService } from "@/server/services/task.service";
import { updateTaskSchema } from "@/server/validators/task.validator";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: taskId } = await params;
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    if (!taskId) {
      return errorResponse("Task ID is required", 400);
    }

    const task = await TaskService.getTaskById(user.userId, taskId);
    if (!task) {
      return errorResponse("Task not found", 404);
    }

    return successResponse(task);
  } catch (error: any) {
    console.error(`GET /api/v1/tasks/${taskId} error:`, error);
    return errorResponse(error.message || "Failed to fetch task", 500);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: taskId } = await params;
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    if (!taskId) {
      return errorResponse("Task ID is required", 400);
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("Request body is required", 400);
    }

    // Security check: strip any attempt to change userId or _id
    delete (body as any).userId;
    delete (body as any)._id;

    const parsed = updateTaskSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((e) => e.message).join(", "),
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const updated = await TaskService.updateTask(user.userId, taskId, parsed.data);
    if (!updated) {
      return errorResponse("Task not found", 404);
    }

    return successResponse(updated);
  } catch (error: any) {
    console.error(`PATCH /api/v1/tasks/${taskId} error:`, error);
    return errorResponse(error.message || "Failed to update task", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: taskId } = await params;
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    if (!taskId) {
      return errorResponse("Task ID is required", 400);
    }

    const deleted = await TaskService.deleteTask(user.userId, taskId);
    if (!deleted) {
      return errorResponse("Task not found", 404);
    }

    return successResponse({ deleted: true, message: "Task deleted successfully" });
  } catch (error: any) {
    console.error(`DELETE /api/v1/tasks/${taskId} error:`, error);
    return errorResponse(error.message || "Failed to delete task", 500);
  }
}
