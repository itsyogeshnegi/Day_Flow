import React from "react";
import { InterviewsDashboard } from "@/features/interviews/components/InterviewsDashboard";

export const metadata = {
  title: "Interviews & Schedule | DayFlow",
  description:
    "Track company interviews, scheduled interview dates, rounds, job portals, applied dates, and referrals.",
};

export default function InterviewsPage() {
  return <InterviewsDashboard />;
}
