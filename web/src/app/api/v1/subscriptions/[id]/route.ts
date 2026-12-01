import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { SubscriptionRepository } from "@/server/repositories/subscription.repository";
import { updateSubscriptionSchema } from "@/server/validators/subscription.validator";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse("Unauthorized", 401);

    const subscription = await SubscriptionRepository.findById(user.userId, id);
    if (!subscription) return errorResponse("Subscription not found", 404);

    return successResponse(subscription);
  } catch (error: any) {
    console.error("GET /api/v1/subscriptions/[id] error:", error);
    return errorResponse(error.message || "Failed to fetch subscription", 500);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse("Unauthorized", 401);

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("Request body is required", 400);
    }

    delete (body as any).userId;
    delete (body as any)._id;

    const parsed = updateSubscriptionSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((e) => e.message).join(", "),
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const updated = await SubscriptionRepository.updateSubscription(
      user.userId,
      id,
      parsed.data
    );
    if (!updated) return errorResponse("Subscription not found", 404);

    return successResponse(updated);
  } catch (error: any) {
    console.error("PATCH /api/v1/subscriptions/[id] error:", error);
    return errorResponse(error.message || "Failed to update subscription", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse("Unauthorized", 401);

    const deleted = await SubscriptionRepository.deleteSubscription(
      user.userId,
      id
    );
    if (!deleted) return errorResponse("Subscription not found", 404);

    return successResponse({ deleted: true });
  } catch (error: any) {
    console.error("DELETE /api/v1/subscriptions/[id] error:", error);
    return errorResponse(error.message || "Failed to delete subscription", 500);
  }
}
