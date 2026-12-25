import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { WishRepository } from "@/server/repositories/wish.repository";
import {
  createWishSchema,
  wishQuerySchema,
} from "@/server/validators/wish.validator";
import {
  bumpDomainVersion,
  stableCacheKey,
  withVersionedCache,
} from "@/server/cache/redis";
import { logError } from "@/server/utils/logger";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sp = req.nextUrl.searchParams;
    const parsed = wishQuerySchema.safeParse({
      type: sp.get("type") || "all",
      status: sp.get("status") || "all",
      search: sp.get("search") || undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid query parameters" }, { status: 400 });
    }

    const key = stableCacheKey("wishlist:list", parsed.data as Record<string, unknown>);
    const data = await withVersionedCache(user.userId, "wishlist", key, async () => {
      const [wishes, summary] = await Promise.all([
        WishRepository.findWishes(user.userId, parsed.data),
        WishRepository.getSummary(user.userId),
      ]);
      return { wishes, summary };
    });

    return NextResponse.json({ success: true, data });
  } catch (err) {
    logError("GET /api/v1/wishlist failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to load wish list" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ success: false, error: "Invalid payload" }, { status: 400 });
    }
    const clean = { ...(body as Record<string, any>) };
    delete clean.userId;
    delete clean._id;

    const parsed = createWishSchema.safeParse(clean);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
        { status: 400 }
      );
    }

    const created = await WishRepository.createWish(user.userId, parsed.data);
    await bumpDomainVersion(user.userId, "wishlist");
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err) {
    logError("POST /api/v1/wishlist failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to create wish" }, { status: 500 });
  }
}
