/**
 * Centralized, deterministic timezone & dateKey utilities.
 * Default IANA timezone: Asia/Kolkata.
 */

export const DEFAULT_TIMEZONE = "Asia/Kolkata";

/**
 * Returns YYYY-MM-DD for a given date in the specified IANA timezone.
 */
export function getLocalDateKey(
  date: Date | string | number = new Date(),
  timezone: string = DEFAULT_TIMEZONE
): string {
  try {
    const d = typeof date === "string" || typeof date === "number" ? new Date(date) : date;
    if (isNaN(d.getTime())) {
      throw new Error("Invalid date");
    }
    // "en-CA" formats as YYYY-MM-DD
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  } catch {
    const d = typeof date === "string" || typeof date === "number" ? new Date(date) : date;
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
}

/**
 * Returns day of week (0 = Sunday, 1 = Monday, ..., 6 = Saturday) for a YYYY-MM-DD dateKey.
 * Uses 12:00:00 UTC anchor so it never shifts due to daylight saving or timezone shifts.
 */
export function getDayOfWeekFromDateKey(dateKey: string): number {
  const [year, month, day] = dateKey.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return d.getUTCDay();
}

/**
 * Add or subtract days from a YYYY-MM-DD dateKey.
 */
export function addDaysToDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day + days, 12, 0, 0));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

/**
 * Compares two dateKeys: returns < 0 if a < b, 0 if a === b, > 0 if a > b.
 */
export function compareDateKeys(a: string, b: string): number {
  return a.localeCompare(b);
}

/**
 * Checks if dateKey is between startDateKey and endDateKey (inclusive).
 */
export function isDateKeyInRange(
  dateKey: string,
  startDateKey: string,
  endDateKey?: string | null
): boolean {
  if (compareDateKeys(dateKey, startDateKey) < 0) return false;
  if (endDateKey && compareDateKeys(dateKey, endDateKey) > 0) return false;
  return true;
}

/**
 * Normalizes habit schedule into { type: "daily" | "selected_days", daysOfWeek: number[] }
 */
export function normalizeHabitSchedule(
  schedule: any,
  fallbackDaysOfWeek?: number[]
): { type: "daily" | "selected_days"; daysOfWeek: number[] } {
  if (typeof schedule === "object" && schedule !== null && Array.isArray(schedule.daysOfWeek)) {
    return {
      type: schedule.type === "daily" ? "daily" : "selected_days",
      daysOfWeek: schedule.daysOfWeek,
    };
  }

  if (typeof schedule === "string") {
    switch (schedule) {
      case "daily":
        return { type: "daily", daysOfWeek: [0, 1, 2, 3, 4, 5, 6] };
      case "weekdays":
        return { type: "selected_days", daysOfWeek: [1, 2, 3, 4, 5] };
      case "weekends":
        return { type: "selected_days", daysOfWeek: [0, 6] };
      case "custom":
        return {
          type: "selected_days",
          daysOfWeek: fallbackDaysOfWeek?.length ? fallbackDaysOfWeek : [1, 2, 3, 4, 5],
        };
      default:
        return { type: "daily", daysOfWeek: [0, 1, 2, 3, 4, 5, 6] };
    }
  }

  return {
    type: "daily",
    daysOfWeek: fallbackDaysOfWeek?.length ? fallbackDaysOfWeek : [0, 1, 2, 3, 4, 5, 6],
  };
}

/**
 * Checks whether a habit is scheduled on a specific dateKey.
 */
export function isHabitScheduledOnDate(
  habit: {
    schedule: any;
    startDateKey: string;
    endDateKey?: string | null;
    daysOfWeek?: number[];
  },
  dateKey: string
): boolean {
  if (!isDateKeyInRange(dateKey, habit.startDateKey, habit.endDateKey)) {
    return false;
  }

  const normalized = normalizeHabitSchedule(habit.schedule, habit.daysOfWeek);
  const dayOfWeek = getDayOfWeekFromDateKey(dateKey);
  return normalized.daysOfWeek.includes(dayOfWeek);
}

/**
 * Generates an inclusive array of consecutive dateKeys from start to end.
 */
export function getDateKeyRange(startDateKey: string, endDateKey: string): string[] {
  const result: string[] = [];
  let current = startDateKey;
  while (compareDateKeys(current, endDateKey) <= 0) {
    result.push(current);
    current = addDaysToDateKey(current, 1);
  }
  return result;
}
