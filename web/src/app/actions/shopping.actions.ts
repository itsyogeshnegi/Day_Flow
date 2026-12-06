"use server";

import { ShoppingRepository } from "@/server/repositories/shopping.repository";
import {
  addShoppingItemSchema,
  createShoppingListSchema,
  shoppingQuerySchema,
  toggleShoppingItemSchema,
  updateShoppingListSchema,
} from "@/server/validators/shopping.validator";
import { requireAuthUser, serialize } from "./_action-utils";
import {
  bumpDomainVersion,
  stableCacheKey,
  withVersionedCache,
} from "@/server/cache/redis";

export async function getShoppingListsAction(params?: {
  category?: string;
  status?: string;
  search?: string;
}) {
  const user = await requireAuthUser();
  const parsed = shoppingQuerySchema.safeParse({
    category: params?.category || "all",
    status: params?.status || "all",
    search: params?.search || undefined,
  });
  if (!parsed.success) {
    throw new Error("Invalid shopping query parameters");
  }

  const key = stableCacheKey("shopping:list", parsed.data as Record<string, unknown>);
  return withVersionedCache(user.userId, "shopping", key, async () => {
    const [lists, summary] = await Promise.all([
      ShoppingRepository.findLists(user.userId, parsed.data),
      ShoppingRepository.getSummary(user.userId),
    ]);
    return serialize({ lists, summary });
  });
}

export async function createShoppingListAction(payload: Record<string, any>) {
  const user = await requireAuthUser();
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;
  const parsed = createShoppingListSchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }
  const created = await ShoppingRepository.createList(user.userId, parsed.data);
  await bumpDomainVersion(user.userId, "shopping");
  return serialize(created);
}

export async function updateShoppingListAction(id: string, payload: Record<string, any>) {
  const user = await requireAuthUser();
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;
  const parsed = updateShoppingListSchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }
  const updated = await ShoppingRepository.updateList(user.userId, id, parsed.data);
  if (!updated) throw new Error("Shopping list not found");
  await bumpDomainVersion(user.userId, "shopping");
  return serialize(updated);
}

export async function toggleShoppingItemAction(
  listId: string,
  itemId: string,
  checked: boolean
) {
  const user = await requireAuthUser();
  const parsed = toggleShoppingItemSchema.safeParse({ checked });
  if (!parsed.success) {
    throw new Error("Invalid item status");
  }
  const updated = await ShoppingRepository.toggleItem(
    user.userId,
    listId,
    itemId,
    parsed.data.checked
  );
  if (!updated) throw new Error("Shopping item not found");
  await bumpDomainVersion(user.userId, "shopping");
  return serialize(updated);
}

export async function addShoppingItemAction(
  listId: string,
  payload: Record<string, any>
) {
  const user = await requireAuthUser();
  const parsed = addShoppingItemSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }
  const updated = await ShoppingRepository.addItem(user.userId, listId, parsed.data);
  if (!updated) throw new Error("Shopping list not found");
  await bumpDomainVersion(user.userId, "shopping");
  return serialize(updated);
}

export async function removeShoppingItemAction(listId: string, itemId: string) {
  const user = await requireAuthUser();
  const updated = await ShoppingRepository.removeItem(user.userId, listId, itemId);
  if (!updated) throw new Error("Shopping item not found");
  await bumpDomainVersion(user.userId, "shopping");
  return serialize(updated);
}

export async function deleteShoppingListAction(id: string) {
  const user = await requireAuthUser();
  const deleted = await ShoppingRepository.deleteList(user.userId, id);
  if (!deleted) throw new Error("Shopping list not found");
  await bumpDomainVersion(user.userId, "shopping");
  return { deleted: true };
}
