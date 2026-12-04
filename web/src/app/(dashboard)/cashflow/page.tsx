import { CashflowDashboard } from "@/features/cashflow/components/CashflowDashboard";

export const metadata = {
  title: "Money Plan & Cashflow | DayFlow",
  description: "Plan monthly salary, freelance income, savings, and fixed EMIs with a live cashflow gauge.",
};

export default function CashflowPage() {
  return <CashflowDashboard />;
}
