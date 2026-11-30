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
    <div className="container mx-auto px-4 py-6 max-w-7xl">
      <AnalyticsDashboard />
    </div>
  );
}
