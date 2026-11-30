"use server";

import { ReminderRepository } from "@/server/repositories/reminder.repository";
import { requireAuthUser, serialize } from "./_action-utils";

export async function getDueRemindersAction() {
  const user = await requireAuthUser();
  const due = await ReminderRepository.findDueReminders(user.userId, new Date());
  return serialize(due);
}

export async function getRemindersAction(limit = 30) {
  const user = await requireAuthUser();
  const list = await ReminderRepository.getUserReminders(user.userId, limit);
  return serialize(list);
}

export async function acknowledgeReminderAction(id: string) {
  const user = await requireAuthUser();
  const updated = await ReminderRepository.acknowledgeReminder(user.userId, id);
  if (!updated) throw new Error("Reminder not found");
  return serialize(updated);
}

export async function dismissReminderAction(id: string) {
  const user = await requireAuthUser();
  const updated = await ReminderRepository.dismissReminder(user.userId, id);
  if (!updated) throw new Error("Reminder not found");
  return serialize(updated);
}
