import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { TaskService } from "@/server/services/task.service";
import { subtaskUpdateSchema } from "@/server/validators/task.validator";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; subtaskId: string }> }
) {
  const { id: taskId, subtaskId } = await params;
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    if (!taskId || !subtaskId) {
      return errorResponse("Task ID and Subtask ID are required", 400);
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("Request body is required", 400);
    }

    const parsed = subtaskUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((e) => e.message).join(", "),
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const updatedTask = await TaskService.updateSubtask(
      user.userId,
      taskId,
      subtaskId,
      parsed.data
    );

    if (!updatedTask) {
      return errorResponse("Task or subtask not found", 404);
    }

    return successResponse(updatedTask);
  } catch (error: any) {
    console.error(`PATCH /api/v1/tasks/${taskId}/subtasks/${subtaskId} error:`, error);
    return errorResponse(error.message || "Failed to update subtask", 500);
  }
}
