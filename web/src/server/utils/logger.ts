type LogLevel = "info" | "warn" | "error";

interface LogContext {
  route?: string;
  action?: string;
  userId?: string;
  durationMs?: number;
  [key: string]: unknown;
}

const SENSITIVE_KEY_PATTERN =
  /password|passwd|cvv|cardnumber|card_number|pin|secret|token|authorization|cookie|apikey|api_key|hash/i;

const ALERT_THROTTLE_MS = 5 * 60 * 1000;

const globalForLogger = globalThis as unknown as {
  __dayflowAlertHistory?: Map<string, number>;
};

function getAlertHistory(): Map<string, number> {
  if (!globalForLogger.__dayflowAlertHistory) {
    globalForLogger.__dayflowAlertHistory = new Map<string, number>();
  }
  return globalForLogger.__dayflowAlertHistory;
}

export function redactSensitiveData(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || value === undefined) return value;
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      stack: process.env.NODE_ENV === "production" ? undefined : value.stack,
    };
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => redactSensitiveData(item, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SENSITIVE_KEY_PATTERN.test(k) ? "[REDACTED]" : redactSensitiveData(v, depth + 1);
    }
    return out;
  }
  return value;
}

function shouldSendAlert(fingerprint: string, now = Date.now()): boolean {
  const history = getAlertHistory();
  const lastSent = history.get(fingerprint);
  if (lastSent && now - lastSent < ALERT_THROTTLE_MS) {
    return false;
  }
  if (history.size > 200) {
    const oldest = history.keys().next().value;
    if (oldest) history.delete(oldest);
  }
  history.set(fingerprint, now);
  return true;
}

async function dispatchErrorAlert(
  message: string,
  context: Record<string, unknown>
): Promise<void> {
  const webhookUrl = (process.env.ERROR_ALERT_WEBHOOK_URL || "").trim();
  if (!webhookUrl) return;

  const fingerprint = `${context.action || context.route || "app"}:${message.slice(0, 80)}`;
  if (!shouldSendAlert(fingerprint)) return;

  try {
    const body = JSON.stringify({
      text: `[DayFlow Error] ${message} (${context.action || context.route || "unknown"})`,
      timestamp: new Date().toISOString(),
      context,
    });
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Never let alert delivery errors break application execution
  }
}

function emitLog(level: LogLevel, message: string, context?: LogContext): void {
  const sanitized = context ? (redactSensitiveData(context) as Record<string, unknown>) : {};
  const payload = {
    level,
    timestamp: new Date().toISOString(),
    message,
    ...sanitized,
  };

  const serialized = JSON.stringify(payload);
  if (level === "error") {
    console.error(serialized);
    void dispatchErrorAlert(message, sanitized);
  } else if (level === "warn") {
    console.warn(serialized);
  } else {
    console.info(serialized);
  }
}

export function logInfo(message: string, context?: LogContext): void {
  emitLog("info", message, context);
}

export function logWarn(message: string, context?: LogContext): void {
  emitLog("warn", message, context);
}

export function logError(message: string, error?: unknown, context?: LogContext): void {
  emitLog("error", message, {
    ...context,
    error: error !== undefined ? redactSensitiveData(error) : undefined,
  });
}

/**
 * Wraps Server Actions / handlers with latency timing and structured error logging.
 */
export async function withActionObservability<T>(
  actionName: string,
  fn: () => Promise<T>,
  context?: Omit<LogContext, "action" | "durationMs">
): Promise<T> {
  const startedAt = Date.now();
  try {
    const result = await fn();
    const durationMs = Date.now() - startedAt;
    if (durationMs > 1500) {
      logWarn(`Slow action: ${actionName}`, {
        ...context,
        action: actionName,
        durationMs,
      });
    }
    return result;
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    logError(`Action failed: ${actionName}`, err, {
      ...context,
      action: actionName,
      durationMs,
    });
    throw err;
  }
}

export function __resetAlertHistoryForTests(): void {
  getAlertHistory().clear();
}
