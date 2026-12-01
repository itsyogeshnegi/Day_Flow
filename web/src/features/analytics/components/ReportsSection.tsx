"use client";

import React from "react";
import {
  FileText,
  Award,
  Calendar,
  Clock,
  Download,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";
import { IAnalyticsReport } from "../types/analytics.types";

interface ReportsSectionProps {
  report: IAnalyticsReport | null;
  isLoading?: boolean;
  onExportCsv?: () => void;
}

export const ReportsSection: React.FC<ReportsSectionProps> = ({
  report,
  isLoading = false,
  onExportCsv,
}) => {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm animate-pulse space-y-6">
        <div className="h-6 w-48 bg-muted rounded" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="h-24 bg-muted/60 rounded-xl" />
          <div className="h-24 bg-muted/60 rounded-xl" />
          <div className="h-24 bg-muted/60 rounded-xl" />
          <div className="h-24 bg-muted/60 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <FileText className="mx-auto h-10 w-10 text-muted-foreground/40 mb-3" />
        <h4 className="text-base font-semibold text-foreground">No Report Generated</h4>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
          Analytics report requires activity data for the selected period. Complete tasks or habits to generate your executive report.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-6">
      {/* Report Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
            <FileText className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-foreground">
                {report.reportTitle || "Executive Productivity Report"}
              </h3>
              <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                Period: {report.period.replace(/_/g, " ").toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 inline" />
              <span>
                {report.dateRange.startDateKey} to {report.dateRange.endDateKey} ({report.dateRange.daysCount} days)
              </span>
              <span>•</span>
              <Clock className="h-3.5 w-3.5 inline" />
              <span>Generated {new Date(report.generatedAt).toLocaleTimeString()}</span>
            </p>
          </div>
        </div>

        {onExportCsv && (
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-secondary px-4 py-2 text-xs font-medium text-secondary-foreground hover:bg-secondary/80 transition-colors shadow-sm self-start sm:self-auto"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Summary CSV</span>
          </button>
        )}
      </div>

      {/* Snapshot Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">Productivity Score</p>
          <p className="text-xl font-bold text-foreground mt-1">
            {report.productivityScore?.score ?? 0}
            <span className="text-xs font-normal text-muted-foreground">/100</span>
          </p>
        </div>
        <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">Task Completion</p>
          <p className="text-xl font-bold text-foreground mt-1">
            {report.taskSummary?.completionRate ?? 0}
            <span className="text-xs font-normal text-muted-foreground">%</span>
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {report.taskSummary?.completedCount ?? 0} done, {report.taskSummary?.remainingCount ?? 0} remaining
          </p>
        </div>
        <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">Habit Consistency</p>
          <p className="text-xl font-bold text-foreground mt-1">
            {report.habitSummary?.consistencyPercentage ?? 0}
            <span className="text-xs font-normal text-muted-foreground">%</span>
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {report.habitSummary?.completedDays ?? 0} / {report.habitSummary?.scheduledDays ?? 0} check-ins
          </p>
        </div>
        <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">Habit Consistency</p>
          <p className="text-xl font-bold text-foreground mt-1">
            {report.habitSummary?.consistencyPercentage ?? 0}
            <span className="text-xs font-normal text-muted-foreground">%</span>
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {report.habitSummary?.completedDays ?? 0} of {report.habitSummary?.scheduledDays ?? 0} scheduled
          </p>
        </div>
      </div>

      {/* Ground-Truth Observations */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3">
        <div className="flex items-center gap-2 text-primary">
          <Award className="h-4 w-4" />
          <h4 className="text-xs font-bold uppercase tracking-wider">Executive Observations</h4>
        </div>
        <ul className="space-y-2 text-xs text-foreground/90">
          {report.observations && report.observations.length > 0 ? (
            report.observations.map((obs, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                <span>{obs}</span>
              </li>
            ))
          ) : (
            <li className="text-muted-foreground italic">No observations logged for this timeframe.</li>
          )}
        </ul>
      </div>

      {/* Ground Truth Guarantee Footnote */}
      <div className="pt-2 text-[11px] text-muted-foreground flex items-center justify-between border-t border-border/50">
        <span className="flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5 text-primary" />
          <span>Verified System Data • Computed strictly from active tasks, habits, and focus logs</span>
        </span>
        <span>Timezone: {report.dateRange?.timezone || "Asia/Kolkata"}</span>
      </div>
    </div>
  );
};
