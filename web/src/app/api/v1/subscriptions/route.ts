import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { SubscriptionRepository } from "@/server/repositories/subscription.repository";
import {
  createSubscriptionSchema,
  subscriptionQuerySchema,
} from "@/server/validators/subscription.validator";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { searchParams } = new URL(req.url);
    const parsed = subscriptionQuerySchema.safeParse({
      kind: searchParams.get("kind") || "all",
      status: searchParams.get("status") || "all",
      category: searchParams.get("category") || undefined,
      search: searchParams.get("search") || undefined,
    });

    if (!parsed.success) {
      return errorResponse(
        "Invalid query parameters",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const [subscriptions, summary] = await Promise.all([
      SubscriptionRepository.findSubscriptions(user.userId, parsed.data),
      SubscriptionRepository.getSummary(user.userId),
    ]);

    return successResponse({ subscriptions, summary });
  } catch (error: any) {
    console.error("GET /api/v1/subscriptions error:", error);
    return errorResponse(error.message || "Failed to fetch subscriptions", 500);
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

    delete (body as any).userId;
    delete (body as any)._id;

    const parsed = createSubscriptionSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((e) => e.message).join(", "),
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const subscription = await SubscriptionRepository.createSubscription(
      user.userId,
      parsed.data
    );
    return successResponse(subscription, undefined, 201);
  } catch (error: any) {
    console.error("POST /api/v1/subscriptions error:", error);
    return errorResponse(error.message || "Failed to create subscription", 500);
  }
}
