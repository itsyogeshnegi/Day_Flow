import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { EventRepository } from "@/server/repositories/event.repository";
import { createEventSchema, eventQuerySchema } from "@/server/validators/event.validator";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { searchParams } = new URL(req.url);
    const parsed = eventQuerySchema.safeParse({
      start: searchParams.get("start") || undefined,
      end: searchParams.get("end") || undefined,
      category: searchParams.get("category") || undefined,
      page: searchParams.get("page") || "1",
      limit: searchParams.get("limit") || "50",
    });

    if (!parsed.success) {
      return errorResponse(
        "Invalid query parameters",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const events = await EventRepository.findEvents(
      user.userId,
      parsed.data.start,
      parsed.data.end,
      parsed.data.category
    );

    return successResponse(events);
  } catch (error: any) {
    console.error("GET /api/v1/events error:", error);
    return errorResponse(error.message || "Failed to fetch events", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("Request body is required", 400);
    }

    // Security: strip forged userId and _id
    delete (body as any).userId;
    delete (body as any)._id;

    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((e) => e.message).join(", "),
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const event = await EventRepository.createEvent(user.userId, parsed.data);
    return successResponse(event, undefined, 201);
  } catch (error: any) {
    console.error("POST /api/v1/events error:", error);
    return errorResponse(error.message || "Failed to create event", 500);
  }
}
