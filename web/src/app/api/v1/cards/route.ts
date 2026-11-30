import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { CardRepository } from "@/server/repositories/card.repository";
import { createCardSchema, cardQuerySchema } from "@/server/validators/card.validator";
import { successResponse, errorResponse } from "@/server/utils/api-response";
import { checkRateLimit } from "@/server/utils/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse("Unauthorized", 401);

    const { searchParams } = new URL(req.url);
    const parsed = cardQuerySchema.safeParse({
      cardType: searchParams.get("cardType") || "all",
      search: searchParams.get("search") || undefined,
    });

    if (!parsed.success) {
      return errorResponse(
        "Invalid query parameters",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const cards = await CardRepository.findCards(user.userId, parsed.data);
    return NextResponse.json(
      { success: true, data: cards },
      { status: 200, headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (error: any) {
    console.error("GET /api/v1/cards error:", error);
    return errorResponse(
      process.env.NODE_ENV === "production" ? "Internal server error" : error.message || "Failed to fetch cards",
      500
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse("Unauthorized", 401);

    const rl = checkRateLimit(`${user.userId}:cards_write`, 30, 60 * 1000);
    if (!rl.success) {
      return errorResponse("Too many requests. Please try again shortly.", 429);
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("Request body is required", 400);
    }

    delete (body as any).userId;
    delete (body as any)._id;

    const parsed = createCardSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((e) => e.message).join(", "),
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const card = await CardRepository.createCard(user.userId, parsed.data);
    return successResponse(card, undefined, 201);
  } catch (error: any) {
    console.error("POST /api/v1/cards error:", error);
    return errorResponse(error.message || "Failed to save card", 500);
  }
}
