"use client";

import React, { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";
import {
  TrendingUp,
  CheckSquare,
  Clock,
  Flame,
  Calendar,
} from "lucide-react";
import { IProductivityTrendItem } from "../types/analytics.types";

interface ProductivityTrendsProps {
  data: IProductivityTrendItem[];
  isLoading?: boolean;
}

type MetricKey = "tasksCompleted" | "focusMinutes" | "habitConsistency";

interface MetricConfig {
  key: MetricKey;
  label: string;
  color: string;
  unit: string;
  icon: React.ComponentType<{ className?: string }>;
}

const METRICS: MetricConfig[] = [
  {
    key: "tasksCompleted",
    label: "Tasks Completed",
    color: "#6366f1", // Indigo
    unit: "tasks",
    icon: CheckSquare,
  },
  {
    key: "focusMinutes",
    label: "Focus Time",
    color: "#06b6d4", // Cyan
    unit: "mins",
    icon: Clock,
  },
  {
    key: "habitConsistency",
    label: "Habit Consistency",
    color: "#10b981", // Emerald
    unit: "%",
    icon: Flame,
  },
];

export const ProductivityTrends: React.FC<ProductivityTrendsProps> = ({
  data,
  isLoading = false,
}) => {
  const [activeMetrics, setActiveMetrics] = useState<Record<MetricKey, boolean>>({
    tasksCompleted: true,
    focusMinutes: true,
    habitConsistency: true,
  });

  const toggleMetric = (key: MetricKey) => {
    setActiveMetrics((prev) => {
      // Don't disable all metrics
      const count = Object.values(prev).filter(Boolean).length;
      if (count === 1 && prev[key]) return prev;
      return { ...prev, [key]: !prev[key] };
    });
  };

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm animate-pulse space-y-4">
        <div className="h-6 w-48 bg-muted rounded" />
        <div className="h-72 w-full bg-muted/60 rounded-xl" />
      </div>
    );
  }

  // Format date for chart X-axis
  const formattedData = data.map((item) => {
    const parts = (item.dateKey || "").split("-");
    const shortLabel = parts.length === 3 ? `${parts[1]}/${parts[2]}` : item.dateKey;
    return {
      ...item,
      label: shortLabel,
    };
  });

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-6">
      {/* Header & Metric Toggles */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-primary/10 p-2 text-primary">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Productivity Trends
              </h3>
              <p className="text-xs text-muted-foreground">
                Daily correlation across completed tasks, focus time, and habit consistency
              </p>
            </div>
          </div>
        </div>

        {/* Metric Selector Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {METRICS.map((m) => {
            const Icon = m.icon;
            const isActive = activeMetrics[m.key];
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => toggleMetric(m.key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  isActive
                    ? "bg-foreground/10 text-foreground border border-foreground/20 shadow-sm"
                    : "bg-muted/40 text-muted-foreground border border-transparent hover:bg-muted"
                }`}
                style={isActive ? { borderLeftColor: m.color, borderLeftWidth: 4 } : {}}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chart Area */}
      {formattedData.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-muted-foreground gap-2">
          <Calendar className="h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm">No trend data available for the selected period.</p>
        </div>
      ) : (
        <div className="h-80 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={formattedData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gradTasks" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="gradFocus" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="gradHabits" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis
                dataKey="label"
                stroke="hsl(var(--muted-foreground))"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="hsl(var(--muted-foreground))"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const row = payload[0].payload as IProductivityTrendItem & { label: string };
                    return (
                      <div className="rounded-xl border border-border bg-popover/95 p-3 text-popover-foreground shadow-lg backdrop-blur-sm text-xs space-y-1.5 min-w-[160px]">
                        <p className="font-semibold text-foreground border-b border-border/50 pb-1">
                          {row.dateKey}
                        </p>
                        {activeMetrics.tasksCompleted && (
                          <div className="flex items-center justify-between text-indigo-500">
                            <span>Tasks Completed:</span>
                            <span className="font-bold">{row.tasksCompleted}</span>
                          </div>
                        )}
                        {activeMetrics.focusMinutes && (
                          <div className="flex items-center justify-between text-cyan-500">
                            <span>Focus Time:</span>
                            <span className="font-bold">{row.focusMinutes} min</span>
                          </div>
                        )}
                        {activeMetrics.habitConsistency && (
                          <div className="flex items-center justify-between text-emerald-500">
                            <span>Habit Consistency:</span>
                            <span className="font-bold">{row.habitConsistency}%</span>
                          </div>
                        )}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              {activeMetrics.tasksCompleted && (
                <Area
                  type="monotone"
                  dataKey="tasksCompleted"
                  name="Tasks Completed"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#gradTasks)"
                />
              )}
              {activeMetrics.focusMinutes && (
                <Area
                  type="monotone"
                  dataKey="focusMinutes"
                  name="Focus Minutes"
                  stroke="#06b6d4"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#gradFocus)"
                />
              )}
              {activeMetrics.habitConsistency && (
                <Area
                  type="monotone"
                  dataKey="habitConsistency"
                  name="Habit Consistency (%)"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#gradHabits)"
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
