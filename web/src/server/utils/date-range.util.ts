export type AnalyticsPeriod =
  | "today"
  | "last_7_days"
  | "last_30_days"
  | "this_week"
  | "last_week"
  | "this_month"
  | "last_month"
  | "custom";

export interface ResolvedDateRange {
  period: AnalyticsPeriod;
  timezone: string;
  startDateKey: string;
  endDateKey: string;
  startDateUtc: Date;
  endDateUtc: Date;
  dateKeys: string[];
  daysCount: number;
  todayKey: string;
  previous: {
    startDateKey: string;
    endDateKey: string;
    startDateUtc: Date;
    endDateUtc: Date;
    dateKeys: string[];
    daysCount: number;
  };
}

/**
 * Returns the current date in YYYY-MM-DD for a given timezone.
 */
export function getTodayKeyInTimezone(timezone: string = "Asia/Kolkata", date: Date = new Date()): string {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(date);
  } catch {
    return date.toISOString().split("T")[0];
  }
}

/**
 * Adds or subtracts days from a YYYY-MM-DD date key.
 */
export function shiftDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().split("T")[0];
}

/**
 * Generates an array of all continuous YYYY-MM-DD dates between start and end (inclusive).
 */
export function generateDateKeys(fromKey: string, toKey: string): string[] {
  const keys: string[] = [];
  let curr = fromKey;
  while (curr <= toKey && keys.length < 366) {
    keys.push(curr);
    curr = shiftDateKey(curr, 1);
  }
  return keys;
}

/**
 * Returns exact start-of-day and end-of-day UTC Date objects for a local YYYY-MM-DD in a timezone.
 */
export function getUtcBoundsForLocalDate(
  dateKey: string,
  timezone: string = "Asia/Kolkata"
): { startUtc: Date; endUtc: Date } {
  const [y, m, d] = dateKey.split("-").map(Number);
  const invDate = new Date(Date.UTC(y, m - 1, d, 0, 0, 0));

  try {
    const tzParts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hour12: false,
    }).formatToParts(invDate);

    const partMap: Record<string, number> = {};
    tzParts.forEach((p) => {
      if (p.type !== "literal") partMap[p.type] = Number(p.value);
    });

    const asLocal = Date.UTC(
      partMap.year,
      partMap.month - 1,
      partMap.day,
      partMap.hour,
      partMap.minute,
      partMap.second
    );
    const offsetMs = asLocal - invDate.getTime();

    const startUtc = new Date(invDate.getTime() - offsetMs);
    const endUtc = new Date(startUtc.getTime() + 24 * 60 * 60 * 1000 - 1);
    return { startUtc, endUtc };
  } catch {
    // Fallback if timezone string is invalid
    const startUtc = new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
    const endUtc = new Date(Date.UTC(y, m - 1, d, 23, 59, 59, 999));
    return { startUtc, endUtc };
  }
}

/**
 * Full resolution of user reporting periods, inclusive dateKeys, UTC query bounds, and previous comparative period.
 */
export function resolveDateRange(
  period: AnalyticsPeriod = "last_7_days",
  customFrom?: string,
  customTo?: string,
  timezone: string = "Asia/Kolkata",
  referenceDate: Date = new Date()
): ResolvedDateRange {
  const todayKey = getTodayKeyInTimezone(timezone, referenceDate);
  const [todayY, todayM, todayD] = todayKey.split("-").map(Number);

  let startKey: string;
  let endKey: string;

  switch (period) {
    case "today":
      startKey = todayKey;
      endKey = todayKey;
      break;

    case "last_7_days":
      startKey = shiftDateKey(todayKey, -6);
      endKey = todayKey;
      break;

    case "last_30_days":
      startKey = shiftDateKey(todayKey, -29);
      endKey = todayKey;
      break;

    case "this_week": {
      // Calculate Monday of current week in user timezone
      const refUtc = new Date(Date.UTC(todayY, todayM - 1, todayD));
      // Sunday is 0, Monday is 1, ..., Saturday is 6
      const day = refUtc.getUTCDay();
      const diffToMonday = day === 0 ? -6 : 1 - day;
      startKey = shiftDateKey(todayKey, diffToMonday);
      endKey = todayKey; // or end of week: shiftDateKey(startKey, 6)
      break;
    }

    case "last_week": {
      const refUtc = new Date(Date.UTC(todayY, todayM - 1, todayD));
      const day = refUtc.getUTCDay();
      const diffToMonday = day === 0 ? -6 : 1 - day;
      const thisMonday = shiftDateKey(todayKey, diffToMonday);
      startKey = shiftDateKey(thisMonday, -7);
      endKey = shiftDateKey(thisMonday, -1);
      break;
    }

    case "this_month": {
      const pad = (n: number) => String(n).padStart(2, "0");
      startKey = `${todayY}-${pad(todayM)}-01`;
      endKey = todayKey;
      break;
    }

    case "last_month": {
      const pad = (n: number) => String(n).padStart(2, "0");
      let lastMonthY = todayY;
      let lastMonthM = todayM - 1;
      if (lastMonthM === 0) {
        lastMonthM = 12;
        lastMonthY -= 1;
      }
      startKey = `${lastMonthY}-${pad(lastMonthM)}-01`;
      // Last day of last month
      const lastDay = new Date(Date.UTC(lastMonthY, lastMonthM, 0)).getUTCDate();
      endKey = `${lastMonthY}-${pad(lastMonthM)}-${pad(lastDay)}`;
      break;
    }

    case "custom": {
      if (customFrom && customTo && customFrom <= customTo) {
        startKey = customFrom;
        endKey = customTo;
      } else if (customFrom) {
        startKey = customFrom;
        endKey = customFrom;
      } else {
        startKey = shiftDateKey(todayKey, -6);
        endKey = todayKey;
      }
      break;
    }

    default:
      startKey = shiftDateKey(todayKey, -6);
      endKey = todayKey;
      break;
  }

  // Safety caps: max 366 days
  const dateKeys = generateDateKeys(startKey, endKey);
  const daysCount = dateKeys.length;

  const { startUtc: startDateUtc } = getUtcBoundsForLocalDate(startKey, timezone);
  const { endUtc: endDateUtc } = getUtcBoundsForLocalDate(endKey, timezone);

  // Calculate previous equivalent period
  let prevStartKey: string;
  let prevEndKey: string;

  if (period === "this_month") {
    // For this_month, previous equivalent is same number of days in last month
    const pad = (n: number) => String(n).padStart(2, "0");
    let lmY = todayY;
    let lmM = todayM - 1;
    if (lmM === 0) {
      lmM = 12;
      lmY -= 1;
    }
    prevStartKey = `${lmY}-${pad(lmM)}-01`;
    prevEndKey = shiftDateKey(prevStartKey, daysCount - 1);
  } else if (period === "last_month") {
    // Previous of last month is the month prior to that
    const pad = (n: number) => String(n).padStart(2, "0");
    let priorY = todayY;
    let priorM = todayM - 2;
    if (priorM <= 0) {
      priorM += 12;
      priorY -= 1;
    }
    prevStartKey = `${priorY}-${pad(priorM)}-01`;
    const lastDay = new Date(Date.UTC(priorY, priorM, 0)).getUTCDate();
    prevEndKey = `${priorY}-${pad(priorM)}-${pad(lastDay)}`;
  } else {
    // Standard previous period of exact duration N days ending immediately before startKey
    prevEndKey = shiftDateKey(startKey, -1);
    prevStartKey = shiftDateKey(prevEndKey, -(daysCount - 1));
  }

  const prevDateKeys = generateDateKeys(prevStartKey, prevEndKey);
  const { startUtc: prevStartUtc } = getUtcBoundsForLocalDate(prevStartKey, timezone);
  const { endUtc: prevEndUtc } = getUtcBoundsForLocalDate(prevEndKey, timezone);

  return {
    period,
    timezone,
    startDateKey: startKey,
    endDateKey: endKey,
    startDateUtc,
    endDateUtc,
    dateKeys,
    daysCount,
    todayKey,
    previous: {
      startDateKey: prevStartKey,
      endDateKey: prevEndKey,
      startDateUtc: prevStartUtc,
      endDateUtc: prevEndUtc,
      dateKeys: prevDateKeys,
      daysCount: prevDateKeys.length,
    },
  };
}
