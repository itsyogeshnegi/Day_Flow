"use client";

import React from "react";
import { ArrowUpRight, ArrowDownRight, Minus, LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MetricComparison } from "../types/analytics.types";

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  comparison?: MetricComparison;
  icon: LucideIcon;
  iconColor?: string;
  badge?: string;
}

export function MetricCard({
  title,
  value,
  subtitle,
  comparison,
  icon: Icon,
  iconColor = "text-primary",
  badge,
}: MetricCardProps) {
  const renderComparison = () => {
    if (!comparison || !comparison.isMeaningful) return null;

    const isPositive = comparison.direction === "improved";
    const isNegative = comparison.direction === "declined";
    const diffSign = comparison.absoluteDiff > 0 ? "+" : "";

    return (
      <div className="flex items-center gap-1 text-[11px] font-semibold mt-1">
        {isPositive ? (
          <span className="flex items-center text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded-md">
            <ArrowUpRight className="h-3 w-3 mr-0.5" />
            {diffSign}
            {comparison.percentageDiff}%
          </span>
        ) : isNegative ? (
          <span className="flex items-center text-rose-500 bg-rose-500/10 px-1.5 py-0.5 rounded-md">
            <ArrowDownRight className="h-3 w-3 mr-0.5" />
            {diffSign}
            {comparison.percentageDiff}%
          </span>
        ) : (
          <span className="flex items-center text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded-md">
            <Minus className="h-3 w-3 mr-0.5" />
            0%
          </span>
        )}
        <span className="text-muted-foreground/80 font-normal">vs prev period</span>
      </div>
    );
  };

  return (
    <Card className="border border-border/80 hover:border-border transition-all shadow-xs overflow-hidden">
      <CardHeader className="p-3.5 sm:p-4 pb-2 flex flex-row items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted-foreground tracking-tight flex items-center gap-1.5 truncate min-w-0">
          <span className="truncate">{title}</span>
          {badge && (
            <span className="rounded bg-primary/10 text-primary text-[10px] font-mono px-1.5 py-0.2 shrink-0">
              {badge}
            </span>
          )}
        </span>
        <div className={`p-1.5 sm:p-2 rounded-lg bg-muted/40 border border-border/40 shrink-0 ${iconColor}`}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>

      <CardContent className="p-3.5 sm:p-4 pt-0 space-y-1">
        <div className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-mono truncate">
          {value}
        </div>

        {renderComparison()}

        {subtitle && (
          <p className="text-[11px] text-muted-foreground leading-relaxed pt-0.5">
            {subtitle}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
