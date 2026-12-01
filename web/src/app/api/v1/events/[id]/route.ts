import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { EventRepository } from "@/server/repositories/event.repository";
import { updateEventSchema } from "@/server/validators/event.validator";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const eventId = id;
    const event = await EventRepository.findById(user.userId, eventId);
    if (!event) {
      return errorResponse("Event not found", 404);
    }

    return successResponse(event);
  } catch (error: any) {
    console.error(`GET /api/v1/events/${id} error:`, error);
    return errorResponse(error.message || "Failed to fetch event", 500);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const eventId = id;
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("Request body is required", 400);
    }

    delete (body as any).userId;
    delete (body as any)._id;

    const parsed = updateEventSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((e) => e.message).join(", "),
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const updated = await EventRepository.updateEvent(user.userId, eventId, parsed.data);
    if (!updated) {
      return errorResponse("Event not found", 404);
    }

    return successResponse(updated);
  } catch (error: any) {
    console.error(`PATCH /api/v1/events/${id} error:`, error);
    return errorResponse(error.message || "Failed to update event", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const eventId = id;
    const deleted = await EventRepository.deleteEvent(user.userId, eventId);
    if (!deleted) {
      return errorResponse("Event not found", 404);
    }

    return successResponse({ deleted: true, message: "Event deleted successfully" });
  } catch (error: any) {
    console.error(`DELETE /api/v1/events/${id} error:`, error);
    return errorResponse(error.message || "Failed to delete event", 500);
  }
}
