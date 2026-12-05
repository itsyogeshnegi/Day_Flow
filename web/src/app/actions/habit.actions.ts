"use server";

import { HabitService } from "@/server/services/habit.service";
import {
  createHabitSchema,
  updateHabitSchema,
  logHabitSchema,
  habitQuerySchema,
  CreateHabitInput,
  UpdateHabitInput,
  LogHabitInput,
} from "@/server/validators/habit.validator";
import { requireAuthUser, serialize } from "./_action-utils";
import { bumpDomainVersion, stableCacheKey, withVersionedCache } from "@/server/cache/redis";

export async function getHabitsAction(params: {
  category?: string;
  archived?: "true" | "false" | "all";
  search?: string;
  date?: string;
} = {}) {
  const user = await requireAuthUser();
  const parsed = habitQuerySchema.safeParse({
    category: params.category || undefined,
    archived: params.archived || undefined,
    search: params.search || undefined,
    date: params.date || undefined,
  });
  if (!parsed.success) {
    throw new Error("Invalid habit query parameters");
  }
  const key = stableCacheKey("habits:list", parsed.data as Record<string, unknown>);
  return withVersionedCache(user.userId, "habits", key, async () => {
    const habits = await HabitService.listHabits(user.userId, parsed.data);
    return serialize(habits);
  });
}

export async function getHabitByIdAction(id: string) {
  const user = await requireAuthUser();
  const habit = await HabitService.getHabitById(user.userId, id);
  if (!habit) throw new Error("Habit not found");
  return serialize(habit);
}

export async function createHabitAction(input: CreateHabitInput) {
  const user = await requireAuthUser();
  const parsed = createHabitSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const habit = await HabitService.createHabit(user.userId, parsed.data);
  await bumpDomainVersion(user.userId, "habits");
  return serialize(habit);
}

export async function updateHabitAction(id: string, input: UpdateHabitInput) {
  const user = await requireAuthUser();
  const parsed = updateHabitSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const habit = await HabitService.updateHabit(user.userId, id, parsed.data);
  if (!habit) throw new Error("Habit not found");
  await bumpDomainVersion(user.userId, "habits");
  return serialize(habit);
}

export async function archiveHabitAction(id: string) {
  const user = await requireAuthUser();
  const habit = await HabitService.archiveHabit(user.userId, id);
  if (!habit) throw new Error("Habit not found");
  await bumpDomainVersion(user.userId, "habits");
  return serialize(habit);
}

export async function restoreHabitAction(id: string) {
  const user = await requireAuthUser();
  const habit = await HabitService.restoreHabit(user.userId, id);
  if (!habit) throw new Error("Habit not found");
  await bumpDomainVersion(user.userId, "habits");
  return serialize(habit);
}

export async function deleteHabitAction(id: string) {
  const user = await requireAuthUser();
  const deleted = await HabitService.deleteHabit(user.userId, id);
  if (!deleted) throw new Error("Habit not found");
  await bumpDomainVersion(user.userId, "habits");
  return { deleted: true };
}

export async function getTodayHabitsAction(date?: string, timezone?: string) {
  const user = await requireAuthUser();
  return withVersionedCache(
    user.userId,
    "habits",
    stableCacheKey("habits:today", { date, timezone }),
    async () => serialize(await HabitService.getTodayHabits(user.userId, timezone, date))
  );
}

export async function getHabitLogsAction(
  id: string,
  params?: { dateKey?: string; from?: string; to?: string }
) {
  const user = await requireAuthUser();
  const logs = await HabitService.getLogs(user.userId, id, params);
  return serialize(logs);
}

export async function logHabitAction(id: string, input: LogHabitInput) {
  const user = await requireAuthUser();
  const parsed = logHabitSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const result = await HabitService.logHabit(user.userId, id, parsed.data);
  if (!result) throw new Error("Habit not found");
  await bumpDomainVersion(user.userId, "habits");
  return serialize(result);
}

export async function undoHabitLogAction(id: string, dateKey: string) {
  const user = await requireAuthUser();
  const result = await HabitService.undoLog(user.userId, id, dateKey);
  if (!result) throw new Error("Habit not found");
  await bumpDomainVersion(user.userId, "habits");
  return serialize(result);
}

export async function getHabitStatsAction(id: string) {
  const user = await requireAuthUser();
  const stats = await HabitService.getHabitStats(user.userId, id);
  if (!stats) throw new Error("Habit not found");
  return serialize(stats);
}

export async function getHabitSummaryAction() {
  const user = await requireAuthUser();
  return withVersionedCache(user.userId, "habits", "habits:summary", async () => {
    const summary = await HabitService.getSummary(user.userId);
    return serialize(summary);
  });
}
