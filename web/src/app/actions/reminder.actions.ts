"use server";

import { ReminderRepository } from "@/server/repositories/reminder.repository";
import { requireAuthUser, serialize } from "./_action-utils";
import { bumpDomainVersion, stableCacheKey, withVersionedCache } from "@/server/cache/redis";

export async function getDueRemindersAction() {
  const user = await requireAuthUser();
  return withVersionedCache(
    user.userId,
    "reminders",
    "reminders:due",
    async () => serialize(await ReminderRepository.findDueReminders(user.userId, new Date())),
    60
  );
}

export async function getRemindersAction(limit = 30) {
  const user = await requireAuthUser();
  return withVersionedCache(
    user.userId,
    "reminders",
    stableCacheKey("reminders:list", { limit }),
    async () => serialize(await ReminderRepository.getUserReminders(user.userId, limit))
  );
}

export async function acknowledgeReminderAction(id: string) {
  const user = await requireAuthUser();
  const updated = await ReminderRepository.acknowledgeReminder(user.userId, id);
  if (!updated) throw new Error("Reminder not found");
  await bumpDomainVersion(user.userId, "reminders");
  return serialize(updated);
}

export async function dismissReminderAction(id: string) {
  const user = await requireAuthUser();
  const updated = await ReminderRepository.dismissReminder(user.userId, id);
  if (!updated) throw new Error("Reminder not found");
  await bumpDomainVersion(user.userId, "reminders");
  return serialize(updated);
}
