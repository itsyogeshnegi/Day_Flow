import React from "react";
import { SubscriptionsDashboard } from "@/features/subscriptions/components/SubscriptionsDashboard";

export const metadata = {
  title: "Subscriptions & Reminders | DayFlow",
  description: "Track recurring subscriptions, renewal dates, and automated advance alerts.",
};

export default function SubscriptionsPage() {
  return <SubscriptionsDashboard />;
}
