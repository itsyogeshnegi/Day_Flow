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

export interface AnalyticsFilterParams {
  period?: AnalyticsPeriod;
  from?: string;
  to?: string;
  startDate?: string;
  endDate?: string;
  timezone?: string;
  compare?: boolean;
}

export class AnalyticsApi {
  private static buildParams(params?: AnalyticsFilterParams): string {
    const search = new URLSearchParams();
    if (params?.period) search.set("period", params.period);
    const fromDate = params?.from || params?.startDate;
    const toDate = params?.to || params?.endDate;
    if (fromDate) {
      search.set("from", fromDate);
      search.set("startDate", fromDate);
    }
    if (toDate) {
      search.set("to", toDate);
      search.set("endDate", toDate);
    }
    if (params?.timezone) search.set("timezone", params.timezone);
    if (params?.compare !== undefined) search.set("compare", String(params.compare));
    return search.toString();
  }

  static async getSummary(params?: AnalyticsFilterParams): Promise<IAnalyticsSummaryResponse> {
    const qs = this.buildParams(params);
    const res = await fetch(`/api/v1/analytics/summary?${qs}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to fetch analytics summary");
    return json.data;
  }

  static async getTasks(params?: AnalyticsFilterParams): Promise<ITaskAnalytics> {
    const qs = this.buildParams(params);
    const res = await fetch(`/api/v1/analytics/tasks?${qs}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to fetch task analytics");
    return json.data;
  }

  static async getHabits(params?: AnalyticsFilterParams): Promise<IHabitAnalytics> {
    const qs = this.buildParams(params);
    const res = await fetch(`/api/v1/analytics/habits?${qs}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to fetch habit analytics");
    return json.data;
  }

  static async getFocus(params?: AnalyticsFilterParams): Promise<IFocusAnalytics> {
    const qs = this.buildParams(params);
    const res = await fetch(`/api/v1/analytics/focus?${qs}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to fetch focus analytics");
    return json.data;
  }

  static async getTrends(params?: AnalyticsFilterParams): Promise<IProductivityTrendItem[]> {
    const qs = this.buildParams(params);
    const res = await fetch(`/api/v1/analytics/trends?${qs}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to fetch productivity trends");
    return json.data;
  }

  static async getComparison(params?: AnalyticsFilterParams): Promise<IPeriodComparison> {
    const qs = this.buildParams(params);
    const res = await fetch(`/api/v1/analytics/comparison?${qs}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to fetch period comparison");
    return json.data;
  }

  static async getReports(params?: AnalyticsFilterParams): Promise<IAnalyticsReport> {
    const qs = this.buildParams(params);
    const res = await fetch(`/api/v1/analytics/reports?${qs}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Failed to fetch analytics report");
    return json.data;
  }

  static async downloadCsv(
    type: AnalyticsExportType,
    params?: AnalyticsFilterParams
  ): Promise<void> {
    const search = new URLSearchParams(this.buildParams(params));
    search.set("type", type);
    search.set("format", "csv");

    const res = await fetch(`/api/v1/analytics/export?${search.toString()}`);
    if (!res.ok) throw new Error("Export download failed");

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dayflow-${type}-${params?.period || "last_7_days"}-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }
}
