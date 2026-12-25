const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Clamps a pagination limit to a safe inclusive integer range [1, max].
 */
export function clampQueryLimit(
  raw: number | undefined | null,
  fallback = 100,
  max = 300
): number {
  if (raw == null || !Number.isFinite(raw)) return fallback;
  const rounded = Math.floor(raw);
  if (rounded < 1) return 1;
  return Math.min(rounded, max);
}

/**
 * Returns the date key if valid YYYY-MM-DD, otherwise undefined.
 */
export function sanitizeDateKey(raw: string | undefined | null): string | undefined {
  if (!raw || typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return DATE_KEY_REGEX.test(trimmed) ? trimmed : undefined;
}
