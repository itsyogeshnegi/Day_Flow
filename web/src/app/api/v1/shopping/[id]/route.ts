import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { ShoppingRepository } from "@/server/repositories/shopping.repository";
import {
  addShoppingItemSchema,
  toggleShoppingItemSchema,
  updateShoppingListSchema,
} from "@/server/validators/shopping.validator";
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
    const payload = body as Record<string, any>;

    let updated = null;
    if (payload.action === "toggleItem" && typeof payload.itemId === "string") {
      const parsed = toggleShoppingItemSchema.safeParse({ checked: payload.checked });
      if (!parsed.success) {
        return NextResponse.json({ success: false, error: "Invalid item status" }, { status: 400 });
      }
      updated = await ShoppingRepository.toggleItem(
        user.userId,
        id,
        payload.itemId,
        parsed.data.checked
      );
    } else if (payload.action === "addItem") {
      const parsed = addShoppingItemSchema.safeParse(payload.item);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
          { status: 400 }
        );
      }
      updated = await ShoppingRepository.addItem(user.userId, id, parsed.data);
    } else if (payload.action === "removeItem" && typeof payload.itemId === "string") {
      updated = await ShoppingRepository.removeItem(user.userId, id, payload.itemId);
    } else {
      const clean = { ...payload };
      delete clean.userId;
      delete clean._id;
      const parsed = updateShoppingListSchema.safeParse(clean);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
          { status: 400 }
        );
      }
      updated = await ShoppingRepository.updateList(user.userId, id, parsed.data);
    }

    if (!updated) {
      return NextResponse.json({ success: false, error: "Shopping list not found" }, { status: 404 });
    }
    await bumpDomainVersion(user.userId, "shopping");
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    logError("PATCH /api/v1/shopping/[id] failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to update shopping list" }, { status: 500 });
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
    const deleted = await ShoppingRepository.deleteList(user.userId, id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: "Shopping list not found" }, { status: 404 });
    }
    await bumpDomainVersion(user.userId, "shopping");
    return NextResponse.json({ success: true, data: { deleted: true } });
  } catch (err) {
    logError("DELETE /api/v1/shopping/[id] failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to delete shopping list" }, { status: 500 });
  }
}
