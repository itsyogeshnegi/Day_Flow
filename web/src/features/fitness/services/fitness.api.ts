import {
  IExerciseEntry,
  IFitnessDashboard,
  IFitnessGoal,
  IFoodEntry,
  MealType,
} from "@/types";
import {
  getFitnessDashboardAction,
  saveFitnessGoalAction,
  createFoodEntryAction,
  deleteFoodEntryAction,
  createExerciseEntryAction,
  deleteExerciseEntryAction,
} from "@/app/actions/fitness.actions";

export interface AnalyzedFoodPayload {
  foodName: string;
  mealType: MealType;
  portionSize: string;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  confidenceNote: string;
}

export class FitnessApiClient {
  static async getDashboard(dateKey: string): Promise<IFitnessDashboard> {
    return getFitnessDashboardAction(dateKey);
  }

  static async saveGoal(payload: IFitnessGoal): Promise<IFitnessGoal> {
    return saveFitnessGoalAction(payload);
  }

  static async createFood(payload: Partial<IFoodEntry>): Promise<IFoodEntry> {
    return createFoodEntryAction(payload);
  }

  static async removeFood(id: string): Promise<void> {
    await deleteFoodEntryAction(id);
  }

  static async createExercise(payload: Partial<IExerciseEntry>): Promise<IExerciseEntry> {
    return createExerciseEntryAction(payload);
  }

  static async removeExercise(id: string): Promise<void> {
    await deleteExerciseEntryAction(id);
  }

  static async analyzeFoodPhoto(params: {
    imageBase64: string;
    mimeType: string;
    mealHint?: MealType;
  }): Promise<AnalyzedFoodPayload> {
    const res = await fetch("/api/v1/fitness/analyze-food", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || "Gemini could not analyze this food photo.");
    }
    return json.data as AnalyzedFoodPayload;
  }
}
