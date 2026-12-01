import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { SubscriptionRepository } from "@/server/repositories/subscription.repository";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse("Unauthorized", 401);

    const updated = await SubscriptionRepository.advanceBillingCycle(
      user.userId,
      id
    );
    if (!updated) return errorResponse("Subscription not found", 404);

    return successResponse(updated);
  } catch (error: any) {
    console.error("POST /api/v1/subscriptions/[id]/renew error:", error);
    return errorResponse(error.message || "Failed to advance billing cycle", 500);
  }
}
