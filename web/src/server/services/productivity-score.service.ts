import { IProductivityScore } from "@/features/analytics/types/analytics.types";

interface CalculateScoreParams {
  taskCompletionRate: number; // 0 - 100
  hasTaskData: boolean;
  habitConsistency: number; // 0 - 100
  hasHabitData: boolean;
  totalFocusMinutes: number;
  daysCount: number;
  dailyFocusGoalMinutes?: number;
}

export class ProductivityScoreService {
  /**
   * Calculates a transparent, mathematically defined Productivity Score (0 - 100).
   * Default weighting: Tasks (40%), Habits (30%), Focus Goal (30%).
   */
  static calculateScore({
    taskCompletionRate,
    hasTaskData,
    habitConsistency,
    hasHabitData,
    totalFocusMinutes,
    daysCount,
    dailyFocusGoalMinutes = 100,
  }: CalculateScoreParams): IProductivityScore {
    // 1. Task Component (0 - 100)
    const taskScore = hasTaskData ? Math.min(100, Math.max(0, Math.round(taskCompletionRate))) : null;

    // 2. Habit Component (0 - 100)
    const habitScore = hasHabitData ? Math.min(100, Math.max(0, Math.round(habitConsistency))) : null;

    // 3. Focus Component (0 - 100)
    // Target is daysCount * dailyFocusGoalMinutes
    const effectiveDays = Math.max(1, daysCount);
    const expectedFocusMinutes = effectiveDays * dailyFocusGoalMinutes;
    const focusRatio = expectedFocusMinutes > 0 ? (totalFocusMinutes / expectedFocusMinutes) * 100 : 0;
    const focusScore = Math.min(100, Math.max(0, Math.round(focusRatio)));

    // Track active components & missing components
    const missingComponents: string[] = [];
    if (taskScore === null) missingComponents.push("Task Deliverables");
    if (habitScore === null) missingComponents.push("Habit Routines");

    // Dynamic weight re-normalization across Tasks (60%) & Habits (40%) when Focus is inactive
    let taskWeight = totalFocusMinutes > 0 ? 0.4 : 0.6;
    let habitWeight = totalFocusMinutes > 0 ? 0.3 : 0.4;
    let focusWeight = totalFocusMinutes > 0 ? 0.3 : 0;

    if (totalFocusMinutes <= 0) {
      if (taskScore === null && habitScore === null) {
        taskWeight = 0;
        habitWeight = 0;
      } else if (taskScore === null) {
        taskWeight = 0;
        habitWeight = 1.0;
      } else if (habitScore === null) {
        taskWeight = 1.0;
        habitWeight = 0;
      }
    } else if (taskScore === null && habitScore === null) {
      // Only focus data available
      taskWeight = 0;
      habitWeight = 0;
      focusWeight = 1.0;
    } else if (taskScore === null) {
      // Re-normalize between habit and focus (0.3 / 0.6 = 50% each)
      taskWeight = 0;
      habitWeight = 0.5;
      focusWeight = 0.5;
    } else if (habitScore === null) {
      // Re-normalize between task and focus (0.4 / 0.7 and 0.3 / 0.7)
      taskWeight = 4 / 7;
      habitWeight = 0;
      focusWeight = 3 / 7;
    }

    const calculatedScore = Math.round(
      (taskScore ?? 0) * taskWeight +
        (habitScore ?? 0) * habitWeight +
        focusScore * focusWeight
    );

    const score = Math.min(100, Math.max(0, calculatedScore));
    const isComplete = missingComponents.length === 0;

    let explanation = `Productivity Score of ${score}/100 computed from: `;
    const parts: string[] = [];
    if (taskScore !== null) {
      parts.push(`Tasks (${taskScore}% completion × ${Math.round(taskWeight * 100)}%)`);
    }
    if (habitScore !== null) {
      parts.push(`Habits (${habitScore}% consistency × ${Math.round(habitWeight * 100)}%)`);
    }
    if (focusWeight > 0) {
      parts.push(
        `Focus (${totalFocusMinutes}/${expectedFocusMinutes}m target × ${Math.round(focusWeight * 100)}%)`
      );
    }
    explanation += parts.length > 0 ? parts.join(" + ") : "No completed activity yet";

    if (missingComponents.length > 0) {
      explanation += `. (Note: ${missingComponents.join(" & ")} had no eligible records in this period; weights were proportionally re-balanced).`;
    }

    return {
      score,
      components: {
        taskScore,
        habitScore,
        focusScore,
      },
      weights: {
        taskWeight: Math.round(taskWeight * 100),
        habitWeight: Math.round(habitWeight * 100),
        focusWeight: Math.round(focusWeight * 100),
      },
      isComplete,
      missingComponents,
      explanation,
      dailyFocusGoalMinutes,
    };
  }
}
