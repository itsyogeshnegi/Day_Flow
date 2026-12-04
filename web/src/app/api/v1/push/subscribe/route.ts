import { NextRequest } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { PushSubscriptionRepository } from "@/server/repositories/push-subscription.repository";
import { getVapidPublicKey, isWebPushConfigured } from "@/server/services/web-push.service";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export const dynamic = "force-dynamic";

const subscribeSchema = z.object({
  endpoint: z.string().url("Valid push endpoint URL is required"),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
  deviceLabel: z.string().trim().max(120).optional(),
});

const unsubscribeSchema = z.object({
  endpoint: z.string().url("Valid push endpoint URL is required"),
});

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse("Unauthorized", 401);

    const devices = await PushSubscriptionRepository.findByUserId(user.userId);
    return successResponse({
      configured: isWebPushConfigured(),
      publicKey: getVapidPublicKey(),
      deviceCount: devices.length,
      devices: devices.map((d) => ({
        _id: d._id,
        endpoint: d.endpoint,
        deviceLabel: d.deviceLabel,
        createdAt: d.createdAt,
      })),
    });
  } catch (error: any) {
    console.error("GET /api/v1/push/subscribe error:", error);
    return errorResponse(error.message || "Failed to load push status", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse("Unauthorized", 401);

    if (!isWebPushConfigured()) {
      return errorResponse("Web Push VAPID keys are not configured on the server.", 503);
    }

    const body = await req.json().catch(() => null);
    const parsed = subscribeSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        400
      );
    }

    const ua = req.headers.get("user-agent") || "";
    const saved = await PushSubscriptionRepository.upsertSubscription(user.userId, {
      endpoint: parsed.data.endpoint,
      keys: parsed.data.keys,
      userAgent: ua.slice(0, 250),
      deviceLabel: parsed.data.deviceLabel || (ua.includes("Mobile") ? "Phone PWA" : "Desktop Browser"),
    });

    return successResponse({ subscribed: true, deviceId: saved._id }, undefined, 201);
  } catch (error: any) {
    console.error("POST /api/v1/push/subscribe error:", error);
    return errorResponse(error.message || "Failed to subscribe device", 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse("Unauthorized", 401);

    const body = await req.json().catch(() => null);
    const parsed = unsubscribeSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("Valid endpoint is required", 400);
    }

    await PushSubscriptionRepository.removeSubscription(user.userId, parsed.data.endpoint);
    return successResponse({ unsubscribed: true });
  } catch (error: any) {
    console.error("DELETE /api/v1/push/subscribe error:", error);
    return errorResponse(error.message || "Failed to unsubscribe", 500);
  }
}
