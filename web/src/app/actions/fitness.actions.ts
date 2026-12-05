"use server";

import { FitnessRepository } from "@/server/repositories/fitness.repository";
import {
  createExerciseEntrySchema,
  createFoodEntrySchema,
  dateKeyRegex,
  upsertFitnessGoalSchema,
} from "@/server/validators/fitness.validator";
import { requireAuthUser, serialize } from "./_action-utils";

export async function getFitnessDashboardAction(dateKey: string) {
  const user = await requireAuthUser();
  if (!dateKeyRegex.test(dateKey)) {
    throw new Error("Date must be in YYYY-MM-DD format");
  }
  const dashboard = await FitnessRepository.getDashboardForDate(user.userId, dateKey);
  return serialize(dashboard);
}

export async function saveFitnessGoalAction(payload: Record<string, any>) {
  const user = await requireAuthUser();
  const parsed = upsertFitnessGoalSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }
  const goal = await FitnessRepository.upsertGoal(user.userId, parsed.data);
  return serialize(goal);
}

export async function createFoodEntryAction(payload: Record<string, any>) {
  const user = await requireAuthUser();
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;
  const parsed = createFoodEntrySchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }
  const created = await FitnessRepository.createFoodEntry(user.userId, parsed.data);
  return serialize(created);
}

export async function deleteFoodEntryAction(id: string) {
  const user = await requireAuthUser();
  const deleted = await FitnessRepository.deleteFoodEntry(user.userId, id);
  if (!deleted) throw new Error("Food entry not found");
  return { deleted: true };
}

export async function createExerciseEntryAction(payload: Record<string, any>) {
  const user = await requireAuthUser();
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;
  const parsed = createExerciseEntrySchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }
  const created = await FitnessRepository.createExerciseEntry(user.userId, parsed.data);
  return serialize(created);
}

export async function deleteExerciseEntryAction(id: string) {
  const user = await requireAuthUser();
  const deleted = await FitnessRepository.deleteExerciseEntry(user.userId, id);
  if (!deleted) throw new Error("Exercise entry not found");
  return { deleted: true };
}
