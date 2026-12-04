"use server";

import { CashflowRepository } from "@/server/repositories/cashflow.repository";
import {
  createCashflowEntrySchema,
  updateCashflowEntrySchema,
  upsertCashflowPlanSchema,
  monthKeyRegex,
} from "@/server/validators/cashflow.validator";
import { requireAuthUser, serialize } from "./_action-utils";

export async function getCashflowDashboardAction(monthKey: string) {
  const user = await requireAuthUser();
  if (!monthKeyRegex.test(monthKey)) {
    throw new Error("Invalid monthKey format (expected YYYY-MM)");
  }
  const dashboard = await CashflowRepository.getDashboard(user.userId, monthKey);
  return serialize(dashboard);
}

export async function saveCashflowPlanAction(payload: Record<string, any>) {
  const user = await requireAuthUser();
  const parsed = upsertCashflowPlanSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }
  const plan = await CashflowRepository.upsertPlan(user.userId, parsed.data);
  return serialize(plan);
}

export async function createCashflowEntryAction(payload: Record<string, any>) {
  const user = await requireAuthUser();
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;
  const parsed = createCashflowEntrySchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }
  const created = await CashflowRepository.createEntry(user.userId, parsed.data);
  return serialize(created);
}

export async function updateCashflowEntryAction(
  id: string,
  payload: Record<string, any>
) {
  const user = await requireAuthUser();
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;
  const parsed = updateCashflowEntrySchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }
  const updated = await CashflowRepository.updateEntry(user.userId, id, parsed.data);
  if (!updated) throw new Error("Cashflow entry not found");
  return serialize(updated);
}

export async function deleteCashflowEntryAction(id: string) {
  const user = await requireAuthUser();
  const deleted = await CashflowRepository.deleteEntry(user.userId, id);
  if (!deleted) throw new Error("Cashflow entry not found");
  return { deleted: true };
}

export async function copyPreviousMonthCashflowAction(monthKey: string) {
  const user = await requireAuthUser();
  if (!monthKeyRegex.test(monthKey)) {
    throw new Error("Invalid monthKey format");
  }
  return CashflowRepository.copyRecurringFromPreviousMonth(user.userId, monthKey);
}
