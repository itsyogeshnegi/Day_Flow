import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { ShoppingRepository } from "@/server/repositories/shopping.repository";
import {
  createShoppingListSchema,
  shoppingQuerySchema,
} from "@/server/validators/shopping.validator";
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
    const parsed = shoppingQuerySchema.safeParse({
      category: sp.get("category") || "all",
      status: sp.get("status") || "all",
      search: sp.get("search") || undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid query parameters" }, { status: 400 });
    }

    const key = stableCacheKey("shopping:list", parsed.data as Record<string, unknown>);
    const data = await withVersionedCache(user.userId, "shopping", key, async () => {
      const [lists, summary] = await Promise.all([
        ShoppingRepository.findLists(user.userId, parsed.data),
        ShoppingRepository.getSummary(user.userId),
      ]);
      return { lists, summary };
    });

    return NextResponse.json({ success: true, data });
  } catch (err) {
    logError("GET /api/v1/shopping failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to load shopping lists" }, { status: 500 });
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

    const parsed = createShoppingListSchema.safeParse(clean);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
        { status: 400 }
      );
    }

    const created = await ShoppingRepository.createList(user.userId, parsed.data);
    await bumpDomainVersion(user.userId, "shopping");
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err) {
    logError("POST /api/v1/shopping failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to create shopping list" }, { status: 500 });
  }
}
