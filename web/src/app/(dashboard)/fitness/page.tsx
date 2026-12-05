import { FitnessDashboard } from "@/features/fitness/components/FitnessDashboard";

export const metadata = {
  title: "Food & Fitness Tracker | DayFlow",
  description: "Scan food photos with Google Gemini AI for calories and track daily running & exercise.",
};

export default function FitnessPage() {
  return <FitnessDashboard />;
}
