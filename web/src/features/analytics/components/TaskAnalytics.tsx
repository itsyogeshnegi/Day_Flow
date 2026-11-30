"use client";

import React from "react";
import {
  CheckCircle2,
  ListTodo,
  AlertCircle,
  Clock,
  Layers,
  BarChart2,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ITaskAnalytics } from "../types/analytics.types";

interface TaskAnalyticsProps {
  tasks: ITaskAnalytics;
}

const PRIORITY_COLORS: Record<string, string> = {
  urgent: "#ef4444",
  high: "#f97316",
  medium: "#3b82f6",
  low: "#6b7280",
};

const CATEGORY_COLORS = [
  "#3b82f6",
  "#10b981",
  "#8b5cf6",
  "#f59e0b",
  "#ec4899",
  "#06b6d4",
  "#64748b",
];

export function TaskAnalytics({ tasks }: TaskAnalyticsProps) {
  const chartData = tasks.dailyCompletions.map((d) => ({
    name: d.dateKey.slice(5), // MM-DD
    fullDate: d.dateKey,
    Completed: d.completed,
    Created: d.created,
  }));

  return (
    <div className="space-y-6">
      {/* Task Metric Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-border/80 bg-card shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            Completed Tasks
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-foreground">
            {tasks.completedCount}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {tasks.completionRate}% completion rate
          </p>
        </div>

        <div className="p-3.5 rounded-xl border border-border/80 bg-card shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-blue-500" />
            Active Remaining
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-foreground">
            {tasks.remainingCount}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {tasks.inProgressCount} currently in progress
          </p>
        </div>

        <div className="p-3.5 rounded-xl border border-border/80 bg-card shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 text-rose-500" />
            Overdue Tasks
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-foreground">
            {tasks.overdueCount}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">Exceeding deadline</p>
        </div>

        <div className="p-3.5 rounded-xl border border-border/80 bg-card shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <ListTodo className="h-3.5 w-3.5 text-primary" />
            New Tasks Created
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-foreground">
            {tasks.createdCount}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {tasks.cancelledCount} cancelled in window
          </p>
        </div>
      </div>

      {/* Daily Completion Chart */}
      <Card className="border border-border/80 shadow-xs">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <BarChart2 className="h-4 w-4 text-primary" />
            Daily Task Completion & Velocity
          </CardTitle>
          <CardDescription className="text-xs">
            Comparison of completed deliverables versus new tasks created each day
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          {chartData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-muted-foreground">
              No task records available for this date range.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis
                    dataKey="name"
                    stroke="#888888"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#888888"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                      color: "var(--foreground)",
                    }}
                  />
                  <Bar dataKey="Completed" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Created" fill="#e2e8f0" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Distributions (Priority & Category) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Priority Breakdown */}
        <Card className="border border-border/80 shadow-xs">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-orange-500" />
              Priority Distribution
            </CardTitle>
            <CardDescription className="text-xs">
              Breakdown of workload by urgency level
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-1 space-y-2.5">
            {tasks.priorityDistribution.map((p) => {
              const total = tasks.createdCount + tasks.completedCount || 1;
              const pct = Math.round((p.count / total) * 100);
              const color = PRIORITY_COLORS[p.priority] || "#6b7280";

              return (
                <div key={p.priority} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="capitalize text-foreground">{p.priority}</span>
                    <span className="font-mono text-muted-foreground">
                      {p.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Category Breakdown */}
        <Card className="border border-border/80 shadow-xs">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Layers className="h-4 w-4 text-primary" />
              Category Workload Allocation
            </CardTitle>
            <CardDescription className="text-xs">
              Deliverables grouped by project domains
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-1 space-y-2.5">
            {tasks.categoryDistribution.length === 0 ? (
              <p className="text-xs text-muted-foreground italic py-4">No categorized deliverables.</p>
            ) : (
              tasks.categoryDistribution.map((c, idx) => {
                const total = tasks.createdCount + tasks.completedCount || 1;
                const pct = Math.round((c.count / total) * 100);
                const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];

                return (
                  <div key={c.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="capitalize text-foreground">{c.category}</span>
                      <span className="font-mono text-muted-foreground">
                        {c.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
