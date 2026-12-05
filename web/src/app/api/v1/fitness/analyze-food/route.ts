import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { verifyBotId } from "@/lib/botid";
import { GeminiService, isGeminiConfigured } from "@/server/services/gemini.service";
import { analyzeFoodImageSchema } from "@/server/validators/fitness.validator";
import { checkRateLimit } from "@/server/utils/rate-limit";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const verification = await verifyBotId();
    if (verification.isBot) {
      return errorResponse("Access denied", 403);
    }

    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const rl = checkRateLimit(`${user.userId}:fitness_analyze_food`, 20, 60 * 1000);
    if (!rl.success) {
      return errorResponse("Too many food scan requests. Please wait a minute.", 429);
    }

    if (!isGeminiConfigured()) {
      return errorResponse(
        "GEMINI_API_KEY is not configured. Add it to your environment variables.",
        503
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("Request body is required", 400);
    }

    const parsed = analyzeFoodImageSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        400
      );
    }

    const analysis = await GeminiService.analyzeFoodPhoto({
      imageBase64: parsed.data.imageBase64,
      mimeType: parsed.data.mimeType,
      mealHint: parsed.data.mealHint,
    });

    return successResponse(analysis);
  } catch (error: any) {
    console.error("POST /api/v1/fitness/analyze-food error:", error);
    return errorResponse(
      error.message || "Failed to analyze food photo with Gemini",
      500
    );
  }
}
