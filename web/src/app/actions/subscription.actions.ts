"use server";

import { SubscriptionRepository } from "@/server/repositories/subscription.repository";
import {
  createSubscriptionSchema,
  updateSubscriptionSchema,
  subscriptionQuerySchema,
} from "@/server/validators/subscription.validator";
import { requireAuthUser, serialize } from "./_action-utils";
import { bumpDomainVersion, stableCacheKey, withVersionedCache } from "@/server/cache/redis";

export async function getSubscriptionsAction(params?: {
  kind?: string;
  status?: string;
  category?: string;
  search?: string;
}) {
  const user = await requireAuthUser();
  const parsed = subscriptionQuerySchema.safeParse({
    kind: params?.kind || "all",
    status: params?.status || "all",
    category: params?.category || undefined,
    search: params?.search || undefined,
  });
  if (!parsed.success) {
    throw new Error("Invalid subscription query parameters");
  }
  const key = stableCacheKey("subscriptions:list", parsed.data as Record<string, unknown>);
  return withVersionedCache(user.userId, "subscriptions", key, async () => {
    const [subscriptions, summary] = await Promise.all([
      SubscriptionRepository.findSubscriptions(user.userId, parsed.data),
      SubscriptionRepository.getSummary(user.userId),
    ]);
    return serialize({ subscriptions, summary });
  });
}

export async function createSubscriptionAction(payload: Record<string, any>) {
  const user = await requireAuthUser();
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;
  const parsed = createSubscriptionSchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const created = await SubscriptionRepository.createSubscription(user.userId, parsed.data);
  await bumpDomainVersion(user.userId, "subscriptions");
  return serialize(created);
}

export async function updateSubscriptionAction(id: string, payload: Record<string, any>) {
  const user = await requireAuthUser();
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;
  const parsed = updateSubscriptionSchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const updated = await SubscriptionRepository.updateSubscription(user.userId, id, parsed.data);
  if (!updated) throw new Error("Subscription not found");
  await bumpDomainVersion(user.userId, "subscriptions");
  return serialize(updated);
}

export async function renewSubscriptionAction(id: string) {
  const user = await requireAuthUser();
  const renewed = await SubscriptionRepository.advanceBillingCycle(user.userId, id);
  if (!renewed) throw new Error("Subscription not found");
  await bumpDomainVersion(user.userId, "subscriptions");
  return serialize(renewed);
}

export async function deleteSubscriptionAction(id: string) {
  const user = await requireAuthUser();
  const deleted = await SubscriptionRepository.deleteSubscription(user.userId, id);
  if (!deleted) throw new Error("Subscription not found");
  await bumpDomainVersion(user.userId, "subscriptions");
  return { deleted: true };
}
