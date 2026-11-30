import React from "react";
import { CardsDashboard } from "@/features/cards/components/CardsDashboard";

export const metadata = {
  title: "Saved Cards Vault | DayFlow",
  description: "Securely store and manage your credit, debit, and virtual card details.",
};

export default function CardsPage() {
  return <CardsDashboard />;
}
