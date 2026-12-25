import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { WishRepository } from "@/server/repositories/wish.repository";
import { updateWishSchema } from "@/server/validators/wish.validator";
import { bumpDomainVersion } from "@/server/cache/redis";
import { logError } from "@/server/utils/logger";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ success: false, error: "Invalid payload" }, { status: 400 });
    }
    const clean = { ...(body as Record<string, any>) };
    delete clean.userId;
    delete clean._id;

    const parsed = updateWishSchema.safeParse(clean);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
        { status: 400 }
      );
    }

    const updated = await WishRepository.updateWish(user.userId, id, parsed.data);
    if (!updated) {
      return NextResponse.json({ success: false, error: "Wish not found" }, { status: 404 });
    }
    await bumpDomainVersion(user.userId, "wishlist");
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    logError("PATCH /api/v1/wishlist/[id] failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to update wish" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const deleted = await WishRepository.deleteWish(user.userId, id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: "Wish not found" }, { status: 404 });
    }
    await bumpDomainVersion(user.userId, "wishlist");
    return NextResponse.json({ success: true, data: { deleted: true } });
  } catch (err) {
    logError("DELETE /api/v1/wishlist/[id] failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to delete wish" }, { status: 500 });
  }
}
