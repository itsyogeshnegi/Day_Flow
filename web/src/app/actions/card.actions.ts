"use server";

import { CardRepository } from "@/server/repositories/card.repository";
import {
  createCardSchema,
  updateCardSchema,
  cardQuerySchema,
} from "@/server/validators/card.validator";
import { checkRateLimit } from "@/server/utils/rate-limit";
import { requireAuthUser, serialize } from "./_action-utils";

export async function getCardsAction(params?: { cardType?: string; search?: string }) {
  const user = await requireAuthUser();
  const parsed = cardQuerySchema.safeParse({
    cardType: params?.cardType || "all",
    search: params?.search || undefined,
  });
  if (!parsed.success) {
    throw new Error("Invalid card query parameters");
  }
  const cards = await CardRepository.findCards(user.userId, parsed.data);
  return serialize(cards);
}

export async function createCardAction(payload: Record<string, any>) {
  const user = await requireAuthUser();
  const rl = checkRateLimit(`${user.userId}:cards_write`, 30, 60 * 1000);
  if (!rl.success) {
    throw new Error("Too many requests. Please try again shortly.");
  }
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;
  const parsed = createCardSchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const created = await CardRepository.createCard(user.userId, parsed.data);
  return serialize(created);
}

export async function updateCardAction(id: string, payload: Record<string, any>) {
  const user = await requireAuthUser();
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;
  const parsed = updateCardSchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const updated = await CardRepository.updateCard(user.userId, id, parsed.data);
  if (!updated) throw new Error("Card not found");
  return serialize(updated);
}

export async function deleteCardAction(id: string) {
  const user = await requireAuthUser();
  const deleted = await CardRepository.deleteCard(user.userId, id);
  if (!deleted) throw new Error("Card not found");
  return { deleted: true };
}
