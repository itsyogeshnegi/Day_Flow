"use server";

import { requireAuthUser, serialize } from "./_action-utils";
import { bumpDomainVersion } from "@/server/cache/redis";
import {
  DEFAULT_GEMINI_MODEL,
  GeminiService,
  isGeminiConfigured,
  ParsedAiQuickAdd,
  parsedAiQuickAddSchema,
} from "@/server/services/gemini.service";
import { TaskService } from "@/server/services/task.service";
import { HabitService } from "@/server/services/habit.service";
import { InterviewRepository } from "@/server/repositories/interview.repository";
import { SubscriptionRepository } from "@/server/repositories/subscription.repository";

export async function getAiStatusAction() {
  await requireAuthUser();
  return {
    configured: isGeminiConfigured(),
    model: DEFAULT_GEMINI_MODEL,
  };
}

export async function parseQuickAddWithAiAction(prompt: string, todayDateKey: string) {
  await requireAuthUser();
  if (!isGeminiConfigured()) {
    return {
      configured: false as const,
      parsed: null,
    };
  }

  const parsed = await GeminiService.parseNaturalLanguageQuickAdd(prompt, todayDateKey);
  return {
    configured: true as const,
    parsed: serialize(parsed),
  };
}

export async function createParsedItemWithAiAction(payload: ParsedAiQuickAdd) {
  const user = await requireAuthUser();
  const parsed = parsedAiQuickAddSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }

  const item = parsed.data;

  if (item.entityType === "task") {
    const created = await TaskService.createTask(user.userId, {
      title: item.title,
      description: item.description || "",
      priority: item.priority,
      category: item.category,
      dueDateKey: item.dueDateKey,
      dueAt: new Date(`${item.dueDateKey}T12:00:00`).toISOString(),
      status: "todo",
      tags: [],
      subtasks: [],
    });
    await bumpDomainVersion(user.userId, "tasks");
    return serialize({ entityType: "task" as const, record: created });
  }

  if (item.entityType === "interview") {
    const roundName = item.roundName || "Round 1";
    const created = await InterviewRepository.createInterview(user.userId, {
      companyName: item.companyName,
      position: item.position,
      interviewDateKey: item.interviewDateKey,
      interviewTime: item.interviewTime || "",
      portalDateKey: null,
      sourceType: item.sourceType,
      referenceOrPortal: item.sourceName || "",
      jobUrl: "",
      currentRound: roundName,
      roundNumber: 1,
      rounds: [
        {
          roundNumber: 1,
          roundName,
          dateKey: item.interviewDateKey,
          time: item.interviewTime || "",
          status: "scheduled",
          notes: item.notes || "",
        },
      ],
      status: "scheduled",
      mode: "online",
      locationOrLink: "",
      reminderEnabled: true,
      reminderDaysBefore: [0, 1],
      notes: item.notes || "",
      color: "#6366f1",
    });
    await bumpDomainVersion(user.userId, "interviews");
    return serialize({ entityType: "interview" as const, record: created });
  }

  if (item.entityType === "emi") {
    const total = item.emiTotalInstallments ?? 12;
    const paid = Math.min(total, item.emiPaidInstallments ?? 0);
    const created = await SubscriptionRepository.createSubscription(user.userId, {
      kind: "emi",
      name: item.name,
      provider: item.provider || "",
      category: item.category || "Credit Card EMI",
      amount: item.amount,
      currency: item.currency || "INR",
      billingCycle: "monthly",
      startDateKey: item.startDateKey,
      nextBillingDateKey: item.nextBillingDateKey,
      endDateKey: null,
      emiTotalInstallments: total,
      emiPaidInstallments: paid,
      emiPrincipalAmount: null,
      emiInterestRate: null,
      reminderEnabled: true,
      reminderDaysBefore: [1, 3],
      autoRenew: false,
      status: paid >= total ? "completed" : "active",
      cardId: null,
      paymentMethodLabel: "",
      websiteUrl: "",
      notes: "",
      color: "#06b6d4",
    });
    await bumpDomainVersion(user.userId, "subscriptions");
    return serialize({ entityType: "emi" as const, record: created });
  }

  const created = await SubscriptionRepository.createSubscription(user.userId, {
    kind: "subscription",
    name: item.name,
    provider: item.provider || "",
    category: item.category || "SaaS",
    amount: item.amount,
    currency: item.currency || "INR",
    billingCycle: item.billingCycle || "monthly",
    startDateKey: item.startDateKey,
    nextBillingDateKey: item.nextBillingDateKey,
    endDateKey: null,
    reminderEnabled: true,
    reminderDaysBefore: [1, 3],
    autoRenew: true,
    status: "active",
    cardId: null,
    paymentMethodLabel: "",
    websiteUrl: "",
    notes: "",
    color: "#6366f1",
  });
  await bumpDomainVersion(user.userId, "subscriptions");
  return serialize({ entityType: "subscription" as const, record: created });
}

export async function generateTodayBriefingAction(timezone = "Asia/Kolkata") {
  const user = await requireAuthUser();
  if (!isGeminiConfigured()) {
    return {
      configured: false as const,
      briefing: null,
    };
  }

  const todayDateKey = new Date().toISOString().split("T")[0];
  const [tasksResult, taskSummary, todayHabits, upcomingInterviews, subscriptions] =
    await Promise.all([
      TaskService.listTasks(user.userId, { view: "today", timezone, page: 1, limit: 15 }),
      TaskService.getTaskSummary(user.userId, timezone),
      HabitService.getTodayHabits(user.userId, timezone),
      InterviewRepository.findInterviews(user.userId, { status: "upcoming" }),
      SubscriptionRepository.findSubscriptions(user.userId, { status: "active" }),
    ]);

  const pendingTasks = tasksResult.tasks
    .filter((t) => t.status !== "completed" && t.status !== "cancelled")
    .slice(0, 10)
    .map((t) => ({
      title: t.title,
      priority: t.priority,
      dueDateKey: t.dueDateKey,
    }));

  const pendingHabits = (todayHabits.habits || [])
    .filter((h: any) => !h.completedToday)
    .slice(0, 8)
    .map((h: any) => h.title);

  const upcomingBills = subscriptions.slice(0, 8).map((s) => ({
    name: s.name,
    kind: s.kind,
    amount: s.amount,
    currency: s.currency,
    nextBillingDateKey: s.nextBillingDateKey,
  }));

  const briefing = await GeminiService.generateDailyBriefing({
    userName: user.name?.split(" ")[0] || "there",
    todayDateKey,
    pendingTasks,
    overdueCount: taskSummary.overdueTasks || 0,
    pendingHabits,
    upcomingInterviews: upcomingInterviews.slice(0, 5).map((i) => ({
      companyName: i.companyName,
      position: i.position,
      interviewDateKey: i.interviewDateKey,
    })),
    upcomingBills,
  });

  return {
    configured: true as const,
    briefing: serialize(briefing),
  };
}

export async function generateInterviewPrepAction(interviewId: string) {
  const user = await requireAuthUser();
  if (!isGeminiConfigured()) {
    return {
      configured: false as const,
      prep: null,
    };
  }

  const interview = await InterviewRepository.findById(user.userId, interviewId);
  if (!interview) {
    throw new Error("Interview not found");
  }

  const prep = await GeminiService.generateInterviewPrep({
    companyName: interview.companyName,
    position: interview.position,
    currentRound: interview.currentRound || `Round ${interview.roundNumber}`,
    notes: interview.notes || "",
  });

  return {
    configured: true as const,
    prep: serialize(prep),
  };
}
