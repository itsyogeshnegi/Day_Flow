import { ICashflowDashboard, ICashflowEntry, ICashflowMonthPlan } from "@/types";
import {
  getCashflowDashboardAction,
  saveCashflowPlanAction,
  createCashflowEntryAction,
  updateCashflowEntryAction,
  deleteCashflowEntryAction,
  copyPreviousMonthCashflowAction,
} from "@/app/actions/cashflow.actions";

export class CashflowApiClient {
  static async getDashboard(monthKey: string): Promise<ICashflowDashboard> {
    return getCashflowDashboardAction(monthKey);
  }

  static async savePlan(payload: Partial<ICashflowMonthPlan> & { monthKey: string }) {
    return saveCashflowPlanAction(payload);
  }

  static async createEntry(payload: Partial<ICashflowEntry>) {
    return createCashflowEntryAction(payload);
  }

  static async updateEntry(id: string, payload: Partial<ICashflowEntry>) {
    return updateCashflowEntryAction(id, payload);
  }

  static async deleteEntry(id: string) {
    return deleteCashflowEntryAction(id);
  }

  static async copyRecurring(monthKey: string) {
    return copyPreviousMonthCashflowAction(monthKey);
  }
}
