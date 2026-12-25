"use server";

import { WishRepository } from "@/server/repositories/wish.repository";
import {
  createWishSchema,
  updateWishSchema,
  wishQuerySchema,
} from "@/server/validators/wish.validator";
import { requireAuthUser, serialize } from "./_action-utils";
import {
  bumpDomainVersion,
  stableCacheKey,
  withVersionedCache,
} from "@/server/cache/redis";

export async function getWishesAction(params?: {
  type?: string;
  status?: string;
  search?: string;
}) {
  const user = await requireAuthUser();
  const parsed = wishQuerySchema.safeParse({
    type: params?.type || "all",
    status: params?.status || "all",
    search: params?.search || undefined,
  });
  if (!parsed.success) {
    throw new Error("Invalid wish list query parameters");
  }

  const key = stableCacheKey("wishlist:list", parsed.data as Record<string, unknown>);
  return withVersionedCache(user.userId, "wishlist", key, async () => {
    const [wishes, summary] = await Promise.all([
      WishRepository.findWishes(user.userId, parsed.data),
      WishRepository.getSummary(user.userId),
    ]);
    return serialize({ wishes, summary });
  });
}

export async function createWishAction(payload: Record<string, any>) {
  const user = await requireAuthUser();
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;
  const parsed = createWishSchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }
  const created = await WishRepository.createWish(user.userId, parsed.data);
  await bumpDomainVersion(user.userId, "wishlist");
  return serialize(created);
}

export async function updateWishAction(id: string, payload: Record<string, any>) {
  const user = await requireAuthUser();
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;
  const parsed = updateWishSchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }
  const updated = await WishRepository.updateWish(user.userId, id, parsed.data);
  if (!updated) throw new Error("Wish not found");
  await bumpDomainVersion(user.userId, "wishlist");
  return serialize(updated);
}

export async function deleteWishAction(id: string) {
  const user = await requireAuthUser();
  const deleted = await WishRepository.deleteWish(user.userId, id);
  if (!deleted) throw new Error("Wish not found");
  await bumpDomainVersion(user.userId, "wishlist");
  return { deleted: true };
}
