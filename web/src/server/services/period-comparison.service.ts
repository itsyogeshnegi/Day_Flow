import {
  IPeriodComparison,
  MetricComparison,
} from "@/features/analytics/types/analytics.types";

interface PeriodMetrics {
  tasksCompleted: number;
  taskCompletionRate: number;
  focusMinutes: number;
  completedFocusSessions: number;
  habitConsistency: number;
  overdueTasks: number;
  productivityScore: number;
}

export class PeriodComparisonService {
  /**
   * Compares two periods and determines mathematical changes and contextual direction.
   */
  static comparePeriods(current: PeriodMetrics, previous: PeriodMetrics): IPeriodComparison {
    return {
      tasksCompleted: this.calculateComparison(
        current.tasksCompleted,
        previous.tasksCompleted,
        "positive_is_good"
      ),
      taskCompletionRate: this.calculateComparison(
        current.taskCompletionRate,
        previous.taskCompletionRate,
        "positive_is_good"
      ),
      focusMinutes: this.calculateComparison(
        current.focusMinutes,
        previous.focusMinutes,
        "positive_is_good"
      ),
      completedFocusSessions: this.calculateComparison(
        current.completedFocusSessions,
        previous.completedFocusSessions,
        "positive_is_good"
      ),
      habitConsistency: this.calculateComparison(
        current.habitConsistency,
        previous.habitConsistency,
        "positive_is_good"
      ),
      overdueTasks: this.calculateComparison(
        current.overdueTasks,
        previous.overdueTasks,
        "negative_is_good" // An increase in overdue tasks is BAD (declined)
      ),
      productivityScore: this.calculateComparison(
        current.productivityScore,
        previous.productivityScore,
        "positive_is_good"
      ),
    };
  }

  private static calculateComparison(
    currVal: number,
    prevVal: number,
    type: "positive_is_good" | "negative_is_good"
  ): MetricComparison {
    const absoluteDiff = Math.round((currVal - prevVal) * 10) / 10;

    let percentageDiff = 0;
    let isMeaningful = true;

    if (prevVal === 0 && currVal === 0) {
      percentageDiff = 0;
      isMeaningful = false;
    } else if (prevVal === 0 && currVal > 0) {
      percentageDiff = 100;
      isMeaningful = true;
    } else if (prevVal > 0) {
      percentageDiff = Math.round(((currVal - prevVal) / prevVal) * 100);
    }

    let direction: "improved" | "declined" | "neutral" = "neutral";

    if (absoluteDiff === 0) {
      direction = "neutral";
    } else if (type === "positive_is_good") {
      direction = absoluteDiff > 0 ? "improved" : "declined";
    } else {
      // For negative_is_good (e.g. overdue tasks):
      // Fewer overdue tasks is improved; more overdue tasks is declined.
      direction = absoluteDiff < 0 ? "improved" : "declined";
    }

    return {
      current: currVal,
      previous: prevVal,
      absoluteDiff,
      percentageDiff,
      direction,
      isMeaningful,
    };
  }
}
