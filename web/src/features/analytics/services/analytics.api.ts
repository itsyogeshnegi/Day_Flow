import {
  IAnalyticsSummaryResponse,
  ITaskAnalytics,
  IHabitAnalytics,
  IFocusAnalytics,
  IProductivityTrendItem,
  IPeriodComparison,
  IAnalyticsReport,
  AnalyticsPeriod,
  AnalyticsExportType,
} from "../types/analytics.types";
import {
  getAnalyticsSummaryAction,
  getTaskAnalyticsAction,
  getHabitAnalyticsAction,
  getFocusAnalyticsAction,
  getProductivityTrendsAction,
  getPeriodComparisonAction,
  getAnalyticsReportsAction,
  exportAnalyticsCsvAction,
} from "@/app/actions/analytics.actions";

export interface AnalyticsFilterParams {
  period?: AnalyticsPeriod;
  from?: string;
  to?: string;
  startDate?: string;
  endDate?: string;
  timezone?: string;
  compare?: boolean;
}

function normalizeParams(params?: AnalyticsFilterParams) {
  return {
    period: params?.period,
    from: params?.from || params?.startDate,
    to: params?.to || params?.endDate,
    timezone: params?.timezone,
    compare: params?.compare,
  };
}

export class AnalyticsApi {
  static async getSummary(params?: AnalyticsFilterParams): Promise<IAnalyticsSummaryResponse> {
    return getAnalyticsSummaryAction(normalizeParams(params));
  }

  static async getTasks(params?: AnalyticsFilterParams): Promise<ITaskAnalytics> {
    return getTaskAnalyticsAction(normalizeParams(params));
  }

  static async getHabits(params?: AnalyticsFilterParams): Promise<IHabitAnalytics> {
    return getHabitAnalyticsAction(normalizeParams(params));
  }

  static async getFocus(params?: AnalyticsFilterParams): Promise<IFocusAnalytics> {
    return getFocusAnalyticsAction(normalizeParams(params));
  }

  static async getTrends(params?: AnalyticsFilterParams): Promise<IProductivityTrendItem[]> {
    return getProductivityTrendsAction(normalizeParams(params));
  }

  static async getComparison(params?: AnalyticsFilterParams): Promise<IPeriodComparison> {
    return getPeriodComparisonAction(normalizeParams(params));
  }

  static async getReports(params?: AnalyticsFilterParams): Promise<IAnalyticsReport> {
    return getAnalyticsReportsAction(normalizeParams(params));
  }

  static async downloadCsv(
    type: AnalyticsExportType,
    params?: AnalyticsFilterParams
  ): Promise<void> {
    const { filename, content } = await exportAnalyticsCsvAction(type, normalizeParams(params));
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }
}
