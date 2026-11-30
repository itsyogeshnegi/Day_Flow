import React from "react";
import { Metadata } from "next";
import { AnalyticsDashboard } from "@/features/analytics";

export const metadata: Metadata = {
  title: "Productivity Analytics | DayFlow",
  description:
    "Executive productivity analytics, real-time performance metrics, trend correlation, and actionable reports.",
};

export default function AnalyticsPage() {
  return (
    <div className="w-full">
      <AnalyticsDashboard />
    </div>
  );
}
