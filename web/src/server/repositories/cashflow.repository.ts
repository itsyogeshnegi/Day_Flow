import mongoose from "mongoose";
import { connectToDatabase } from "@/server/db/mongodb";
import { CashflowEntryModel, CashflowPlanModel } from "@/server/models/Cashflow";
import { SubscriptionRepository } from "./subscription.repository";
import { memoryDb } from "./memoryStore";
import {
  ICashflowDashboard,
  ICashflowEntry,
  ICashflowMonthPlan,
} from "@/types";
import {
  CreateCashflowEntryInput,
  UpdateCashflowEntryInput,
  UpsertCashflowPlanInput,
} from "../validators/cashflow.validator";

function normalizeEntry(doc: any): ICashflowEntry {
  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    monthKey: doc.monthKey || String(doc.dateKey || "").slice(0, 7),
    type: doc.type,
    title: doc.title,
    sourceOrClient: doc.sourceOrClient || "",
    category: doc.category || "General",
    amount: Number(doc.amount || 0),
    currency: doc.currency || "INR",
    dateKey: doc.dateKey,
    status: doc.status || "received",
    isRecurring: Boolean(doc.isRecurring),
    notes: doc.notes || "",
    createdAt: doc.createdAt
      ? new Date(doc.createdAt).toISOString()
      : new Date().toISOString(),
    updatedAt: doc.updatedAt
      ? new Date(doc.updatedAt).toISOString()
      : new Date().toISOString(),
  };
}

function getPreviousMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 2, 1));
  const py = dt.getUTCFullYear();
  const pm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  return `${py}-${pm}`;
}

function formatMonthOffsetLabel(baseMonthKey: string, monthsAhead: number): string {
  const [y, m] = baseMonthKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + monthsAhead, 1));
  return dt.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export class CashflowRepository {
  static async getEntriesForMonth(
    userId: string,
    monthKey: string
  ): Promise<ICashflowEntry[]> {
    const db = await connectToDatabase();
    if (db) {
      const docs = await CashflowEntryModel.find({ userId, monthKey })
        .sort({ dateKey: -1, createdAt: -1 })
        .lean()
        .exec();
      return docs.map(normalizeEntry);
    }

    return memoryDb.cashflowEntries
      .filter((e) => e.userId === userId && e.monthKey === monthKey)
      .map(normalizeEntry)
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }

  static async getPlanForMonth(
    userId: string,
    monthKey: string
  ): Promise<ICashflowMonthPlan> {
    const db = await connectToDatabase();
    if (db) {
      const doc = await CashflowPlanModel.findOne({ userId, monthKey }).lean().exec();
      if (doc) {
        return {
          monthKey: doc.monthKey,
          monthlySalaryTarget: Number(doc.monthlySalaryTarget || 0),
          savingsTarget: Number(doc.savingsTarget || 0),
          currency: doc.currency || "INR",
          notes: doc.notes || "",
        };
      }
      // Fall back to latest configured plan for recurring salary baseline
      const latest = await CashflowPlanModel.findOne({ userId })
        .sort({ monthKey: -1 })
        .lean()
        .exec();
      return {
        monthKey,
        monthlySalaryTarget: latest ? Number(latest.monthlySalaryTarget || 0) : 0,
        savingsTarget: latest ? Number(latest.savingsTarget || 0) : 0,
        currency: latest?.currency || "INR",
        notes: "",
      };
    }

    const found = memoryDb.cashflowPlans.find(
      (p) => p.userId === userId && p.monthKey === monthKey
    );
    return (
      found || {
        monthKey,
        monthlySalaryTarget: 0,
        savingsTarget: 0,
        currency: "INR",
        notes: "",
      }
    );
  }

  static async upsertPlan(
    userId: string,
    input: UpsertCashflowPlanInput
  ): Promise<ICashflowMonthPlan> {
    const db = await connectToDatabase();
    if (db) {
      const doc = await CashflowPlanModel.findOneAndUpdate(
        { userId, monthKey: input.monthKey },
        { $set: input },
        { upsert: true, new: true, runValidators: true }
      )
        .lean()
        .exec();
      return {
        monthKey: doc!.monthKey,
        monthlySalaryTarget: Number(doc!.monthlySalaryTarget || 0),
        savingsTarget: Number(doc!.savingsTarget || 0),
        currency: doc!.currency || "INR",
        notes: doc!.notes || "",
      };
    }

    const idx = memoryDb.cashflowPlans.findIndex(
      (p) => p.userId === userId && p.monthKey === input.monthKey
    );
    const nextPlan: ICashflowMonthPlan & { userId: string } = {
      userId,
      monthKey: input.monthKey,
      monthlySalaryTarget: input.monthlySalaryTarget ?? 0,
      savingsTarget: input.savingsTarget ?? 0,
      currency: input.currency || "INR",
      notes: input.notes || "",
    };
    if (idx >= 0) memoryDb.cashflowPlans[idx] = nextPlan;
    else memoryDb.cashflowPlans.push(nextPlan);
    return nextPlan;
  }

  static async createEntry(
    userId: string,
    input: CreateCashflowEntryInput
  ): Promise<ICashflowEntry> {
    const monthKey = input.monthKey || input.dateKey.slice(0, 7);
    const db = await connectToDatabase();

    if (db) {
      const doc = await CashflowEntryModel.create({
        ...input,
        userId,
        monthKey,
      });
      return normalizeEntry(doc.toObject());
    }

    const now = new Date().toISOString();
    const raw = {
      ...input,
      _id: `cf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      monthKey,
      createdAt: now,
      updatedAt: now,
    };
    memoryDb.cashflowEntries.unshift(raw);
    return normalizeEntry(raw);
  }

  static async updateEntry(
    userId: string,
    id: string,
    input: UpdateCashflowEntryInput
  ): Promise<ICashflowEntry | null> {
    const db = await connectToDatabase();
    const updateData: any = { ...input };
    delete updateData.userId;
    delete updateData._id;
    if (input.dateKey && !input.monthKey) {
      updateData.monthKey = input.dateKey.slice(0, 7);
    }

    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await CashflowEntryModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: updateData },
        { new: true, runValidators: true }
      )
        .lean()
        .exec();
      return doc ? normalizeEntry(doc) : null;
    }

    const idx = memoryDb.cashflowEntries.findIndex(
      (e) => e._id === id && e.userId === userId
    );
    if (idx === -1) return null;
    memoryDb.cashflowEntries[idx] = {
      ...memoryDb.cashflowEntries[idx],
      ...updateData,
      updatedAt: new Date().toISOString(),
    };
    return normalizeEntry(memoryDb.cashflowEntries[idx]);
  }

  static async deleteEntry(userId: string, id: string): Promise<boolean> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await CashflowEntryModel.deleteOne({ _id: id, userId }).exec();
      return (res.deletedCount || 0) > 0;
    }

    const prev = memoryDb.cashflowEntries.length;
    memoryDb.cashflowEntries = memoryDb.cashflowEntries.filter(
      (e) => !(e._id === id && e.userId === userId)
    );
    return memoryDb.cashflowEntries.length < prev;
  }

  static async copyRecurringFromPreviousMonth(
    userId: string,
    targetMonthKey: string
  ): Promise<{ copied: number }> {
    const prevMonthKey = getPreviousMonthKey(targetMonthKey);
    const [prevEntries, currentEntries] = await Promise.all([
      this.getEntriesForMonth(userId, prevMonthKey),
      this.getEntriesForMonth(userId, targetMonthKey),
    ]);

    const existingSignatures = new Set(
      currentEntries.map((e) => `${e.type}::${e.title}::${e.amount}`)
    );

    let copied = 0;
    for (const item of prevEntries) {
      if (!item.isRecurring) continue;
      const sig = `${item.type}::${item.title}::${item.amount}`;
      if (existingSignatures.has(sig)) continue;

      const day = item.dateKey.slice(8, 10) || "01";
      const nextDateKey = `${targetMonthKey}-${day}`;
      const isIncome =
        item.type === "salary" ||
        item.type === "freelance" ||
        item.type === "extra_income";

      await this.createEntry(userId, {
        monthKey: targetMonthKey,
        type: item.type,
        title: item.title,
        sourceOrClient: item.sourceOrClient || "",
        category: item.category,
        amount: item.amount,
        currency: item.currency,
        dateKey: nextDateKey,
        status: isIncome ? "expected" : "planned",
        isRecurring: true,
        notes: item.notes || "",
      });
      copied++;
    }

    return { copied };
  }

  static async getDashboard(
    userId: string,
    monthKey: string
  ): Promise<ICashflowDashboard> {
    const [entries, plan, allSubs] = await Promise.all([
      this.getEntriesForMonth(userId, monthKey),
      this.getPlanForMonth(userId, monthKey),
      SubscriptionRepository.findSubscriptions(userId),
    ]);

    let salaryTotal = 0;
    let freelanceTotal = 0;
    let extraIncomeTotal = 0;
    let receivedIncome = 0;
    let expectedIncome = 0;
    let expensesTotal = 0;
    let investmentsTotal = 0;
    let savingsTotal = 0;

    for (const entry of entries) {
      if (entry.type === "salary") {
        salaryTotal += entry.amount;
      } else if (entry.type === "freelance") {
        freelanceTotal += entry.amount;
      } else if (entry.type === "extra_income") {
        extraIncomeTotal += entry.amount;
      } else if (entry.type === "expense") {
        expensesTotal += entry.amount;
      } else if (entry.type === "investment") {
        investmentsTotal += entry.amount;
      } else if (entry.type === "saving") {
        savingsTotal += entry.amount;
      }

      if (
        entry.type === "salary" ||
        entry.type === "freelance" ||
        entry.type === "extra_income"
      ) {
        if (entry.status === "received") receivedIncome += entry.amount;
        else expectedIncome += entry.amount;
      }
    }

    // If user hasn't logged a salary entry yet this month but set a Monthly Salary Baseline in plan, use it in gauge
    const effectiveSalary =
      salaryTotal > 0 ? salaryTotal : Number(plan.monthlySalaryTarget || 0);
    if (salaryTotal === 0 && effectiveSalary > 0) {
      salaryTotal = effectiveSalary;
      expectedIncome += effectiveSalary;
    }

    const totalIncome = salaryTotal + freelanceTotal + extraIncomeTotal;

    const activeSubs = allSubs.filter(
      (s) => s.status === "active" || s.status === "trial"
    );

    let emiTotal = 0;
    let subscriptionsTotal = 0;

    const syncedCommitments = activeSubs.map((s) => {
      let monthlyAmt = s.amount;
      if (s.billingCycle === "weekly") monthlyAmt = s.amount * 4.33;
      else if (s.billingCycle === "quarterly") monthlyAmt = s.amount / 3;
      else if (s.billingCycle === "yearly") monthlyAmt = s.amount / 12;

      if (s.kind === "emi") emiTotal += monthlyAmt;
      else subscriptionsTotal += monthlyAmt;

      const totalEmis = s.emiTotalInstallments ?? null;
      const paidEmis = s.emiPaidInstallments ?? 0;
      const remainingMonths =
        s.kind === "emi" && totalEmis != null
          ? Math.max(0, totalEmis - paidEmis)
          : null;

      return {
        _id: s._id,
        name: s.name,
        kind: s.kind,
        amount: Math.round(monthlyAmt * 100) / 100,
        currency: s.currency,
        nextBillingDateKey: s.nextBillingDateKey,
        emiPaidInstallments: s.emiPaidInstallments ?? null,
        emiTotalInstallments: s.emiTotalInstallments ?? null,
        remainingMonths,
        paymentMethodLabel: s.paymentMethodLabel || "",
      };
    });

    const emiReliefTimeline = syncedCommitments
      .filter((c) => c.kind === "emi" && c.remainingMonths != null && c.remainingMonths > 0)
      .sort((a, b) => (a.remainingMonths || 0) - (b.remainingMonths || 0))
      .map((c) => ({
        name: c.name,
        monthlyAmount: c.amount,
        currency: c.currency,
        remainingMonths: c.remainingMonths!,
        payoffMonthLabel: formatMonthOffsetLabel(monthKey, Math.max(0, c.remainingMonths! - 1)),
      }));

    const fixedCommitmentsTotal = Math.round((emiTotal + subscriptionsTotal) * 100) / 100;
    const freeCashflow =
      Math.round(
        (totalIncome - fixedCommitmentsTotal - expensesTotal - investmentsTotal - savingsTotal) *
          100
      ) / 100;

    const commitmentRatioPct =
      totalIncome > 0 ? Math.round((fixedCommitmentsTotal / totalIncome) * 100) : 0;
    const savingsRatePct =
      totalIncome > 0
        ? Math.max(
            0,
            Math.round(
              ((investmentsTotal + savingsTotal + Math.max(0, freeCashflow)) / totalIncome) *
                100
            )
          )
        : 0;

    return {
      monthKey,
      plan,
      entries,
      summary: {
        salaryTotal: Math.round(salaryTotal * 100) / 100,
        freelanceTotal: Math.round(freelanceTotal * 100) / 100,
        extraIncomeTotal: Math.round(extraIncomeTotal * 100) / 100,
        totalIncome: Math.round(totalIncome * 100) / 100,
        receivedIncome: Math.round(receivedIncome * 100) / 100,
        expectedIncome: Math.round(expectedIncome * 100) / 100,
        emiTotal: Math.round(emiTotal * 100) / 100,
        subscriptionsTotal: Math.round(subscriptionsTotal * 100) / 100,
        fixedCommitmentsTotal,
        expensesTotal: Math.round(expensesTotal * 100) / 100,
        investmentsTotal: Math.round(investmentsTotal * 100) / 100,
        savingsTotal: Math.round(savingsTotal * 100) / 100,
        freeCashflow,
        commitmentRatioPct,
        savingsRatePct,
      },
      syncedCommitments,
      emiReliefTimeline,
    };
  }
}
