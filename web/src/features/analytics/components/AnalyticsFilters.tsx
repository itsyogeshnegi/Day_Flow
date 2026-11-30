"use client";

import React, { useState } from "react";
import {
  Calendar,
  RotateCcw,
  Download,
  ChevronDown,
  FileSpreadsheet,
  Check,
} from "lucide-react";
import { AnalyticsPeriod, AnalyticsExportType } from "../types/analytics.types";

interface AnalyticsFiltersProps {
  period: AnalyticsPeriod;
  onPeriodChange: (period: AnalyticsPeriod) => void;
  customStartDate?: string;
  customEndDate?: string;
  onCustomDateChange?: (start: string, end: string) => void;
  onRefresh: () => void;
  onExportCsv: (type: AnalyticsExportType) => Promise<void>;
  isRefreshing?: boolean;
}

const PERIOD_OPTIONS: { value: AnalyticsPeriod; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "last_7_days", label: "Last 7 Days" },
  { value: "last_30_days", label: "Last 30 Days" },
  { value: "this_week", label: "This Week" },
  { value: "last_week", label: "Last Week" },
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "custom", label: "Custom Range" },
];

const EXPORT_OPTIONS: { type: AnalyticsExportType; label: string; description: string }[] = [
  { type: "combined_summary", label: "Executive Summary", description: "All metrics & score breakdown" },
  { type: "tasks", label: "Task Analytics", description: "Created, completed & overdue tasks" },
  { type: "habits", label: "Habit Performance", description: "Streaks, consistency & logs" },
  { type: "focus", label: "Focus & Deep Work", description: "Sessions, duration & completion" },
  { type: "daily_activity", label: "Daily Productivity Timeline", description: "Day-by-day correlated metrics" },
];

export const AnalyticsFilters: React.FC<AnalyticsFiltersProps> = ({
  period,
  onPeriodChange,
  customStartDate = "",
  customEndDate = "",
  onCustomDateChange,
  onRefresh,
  onExportCsv,
  isRefreshing = false,
}) => {
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [exportingType, setExportingType] = useState<AnalyticsExportType | null>(null);
  const [localStart, setLocalStart] = useState(customStartDate);
  const [localEnd, setLocalEnd] = useState(customEndDate);

  const handleApplyCustomDates = (e: React.FormEvent) => {
    e.preventDefault();
    if (localStart && localEnd && onCustomDateChange) {
      if (localStart <= localEnd) {
        onCustomDateChange(localStart, localEnd);
      }
    }
  };

  const handleExport = async (type: AnalyticsExportType) => {
    try {
      setExportingType(type);
      await onExportCsv(type);
    } finally {
      setExportingType(null);
      setShowExportMenu(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        {/* Period Selector Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none -mx-1 px-1 max-w-full">
          {PERIOD_OPTIONS.map((opt) => {
            const isSelected = period === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onPeriodChange(opt.value)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all shrink-0 ${
                  isSelected
                    ? "bg-primary text-primary-foreground shadow-sm font-semibold"
                    : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Action Buttons: Refresh & Export */}
        <div className="flex items-center gap-2 self-start lg:self-auto">
          {/* Refresh Button */}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-border bg-background hover:bg-muted text-foreground transition-colors disabled:opacity-50"
            title="Refresh analytics data"
          >
            <RotateCcw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          {/* Export Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium bg-foreground text-background hover:bg-foreground/90 transition-colors shadow-sm"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
              <ChevronDown className="h-3 w-3 opacity-70" />
            </button>

            {showExportMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowExportMenu(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-border bg-popover p-2 text-popover-foreground shadow-xl z-50 animate-in fade-in zoom-in-95">
                  <div className="px-2 py-1.5 border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Export Clean CSV
                  </div>
                  <div className="mt-1 space-y-1">
                    {EXPORT_OPTIONS.map((opt) => (
                      <button
                        key={opt.type}
                        type="button"
                        onClick={() => handleExport(opt.type)}
                        disabled={exportingType !== null}
                        className="w-full text-left flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-xs transition-colors hover:bg-muted/80 disabled:opacity-50"
                      >
                        <FileSpreadsheet className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="font-medium text-foreground">{opt.label}</p>
                          <p className="text-[10px] text-muted-foreground">{opt.description}</p>
                        </div>
                        {exportingType === opt.type && (
                          <div className="h-3.5 w-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Custom Date Range Picker Accordion */}
      {period === "custom" && (
        <form
          onSubmit={handleApplyCustomDates}
          className="flex flex-wrap items-center gap-3 pt-3 border-t border-border animate-in fade-in"
        >
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-medium flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" /> Start:
            </span>
            <input
              type="date"
              value={localStart}
              onChange={(e) => setLocalStart(e.target.value)}
              className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              required
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-medium flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" /> End:
            </span>
            <input
              type="date"
              value={localEnd}
              onChange={(e) => setLocalEnd(e.target.value)}
              className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              required
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Apply Range</span>
          </button>
        </form>
      )}
    </div>
  );
};
