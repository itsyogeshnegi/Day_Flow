"use server";

import { AnalyticsService } from "@/server/services/analytics.service";
import {
  analyticsQuerySchema,
  analyticsExportSchema,
} from "@/server/validators/analytics.validator";
import { checkRateLimit } from "@/server/utils/rate-limit";
import { AnalyticsExportType } from "@/features/analytics/types/analytics.types";
import { requireAuthUser, serialize } from "./_action-utils";

export interface AnalyticsActionParams {
  period?: string;
  from?: string;
  to?: string;
  timezone?: string;
  compare?: boolean;
}

function parseAnalyticsParams(params?: AnalyticsActionParams, defaultTz = "Asia/Kolkata") {
  const parsed = analyticsQuerySchema.safeParse({
    period: params?.period || undefined,
    from: params?.from || undefined,
    to: params?.to || undefined,
    timezone: params?.timezone || defaultTz,
    compare: params?.compare !== undefined ? String(params.compare) : undefined,
  });
  if (!parsed.success) {
    throw new Error("Invalid analytics parameters");
  }
  return parsed.data;
}

export async function getAnalyticsSummaryAction(params?: AnalyticsActionParams) {
  const user = await requireAuthUser();
  const query = parseAnalyticsParams(params, user.timezone || "Asia/Kolkata");
  const summary = await AnalyticsService.getAnalyticsSummary(user.userId, query);
  return serialize(summary);
}

export async function getTaskAnalyticsAction(params?: AnalyticsActionParams) {
  const user = await requireAuthUser();
  const query = parseAnalyticsParams(params, user.timezone || "Asia/Kolkata");
  const data = await AnalyticsService.getTaskAnalytics(user.userId, query);
  return serialize(data);
}

export async function getHabitAnalyticsAction(params?: AnalyticsActionParams) {
  const user = await requireAuthUser();
  const query = parseAnalyticsParams(params, user.timezone || "Asia/Kolkata");
  const data = await AnalyticsService.getHabitAnalytics(user.userId, query);
  return serialize(data);
}

export async function getFocusAnalyticsAction(params?: AnalyticsActionParams) {
  const user = await requireAuthUser();
  const query = parseAnalyticsParams(params, user.timezone || "Asia/Kolkata");
  const data = await AnalyticsService.getFocusAnalytics(user.userId, query);
  return serialize(data);
}

export async function getProductivityTrendsAction(params?: AnalyticsActionParams) {
  const user = await requireAuthUser();
  const query = parseAnalyticsParams(params, user.timezone || "Asia/Kolkata");
  const data = await AnalyticsService.getProductivityTrends(user.userId, query);
  return serialize(data);
}

export async function getPeriodComparisonAction(params?: AnalyticsActionParams) {
  const user = await requireAuthUser();
  const query = parseAnalyticsParams(params, user.timezone || "Asia/Kolkata");
  const data = await AnalyticsService.getPeriodComparison(user.userId, query);
  return serialize(data);
}

export async function getAnalyticsReportsAction(params?: AnalyticsActionParams) {
  const user = await requireAuthUser();
  const query = parseAnalyticsParams(params, user.timezone || "Asia/Kolkata");
  const data = await AnalyticsService.getReports(user.userId, query);
  return serialize(data);
}

export async function exportAnalyticsCsvAction(
  type: AnalyticsExportType,
  params?: AnalyticsActionParams
) {
  const user = await requireAuthUser();
  const rateLimit = checkRateLimit(`${user.userId}:export`, 10, 60 * 1000);
  if (!rateLimit.success) {
    throw new Error("Too many export requests. Please try again shortly.");
  }

  const parsed = analyticsExportSchema.safeParse({
    period: params?.period || undefined,
    from: params?.from || undefined,
    to: params?.to || undefined,
    timezone: params?.timezone || user.timezone || "Asia/Kolkata",
    type,
    format: "csv",
  });
  if (!parsed.success) {
    throw new Error("Invalid export parameters");
  }

  const csvContent = await AnalyticsService.exportAnalytics(user.userId, parsed.data);
  const filename = `dayflow-analytics-${parsed.data.type}-${parsed.data.period}-${new Date().toISOString().split("T")[0]}.csv`;
  return { filename, content: csvContent };
}
