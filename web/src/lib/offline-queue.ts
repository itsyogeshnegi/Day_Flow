"use client";

export type OfflineActionType =
  | "shopping:toggleItem"
  | "shopping:addItem"
  | "shopping:removeItem";

export interface OfflineQueueItem {
  id: string;
  type: OfflineActionType;
  payload: Record<string, unknown>;
  createdAt: number;
  retries: number;
}

const STORAGE_KEY = "dayflow_offline_queue_v1";
const MAX_QUEUE_ITEMS = 100;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  listeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore subscriber errors
    }
  });
}

export function subscribeOfflineQueue(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function readOfflineQueue(): OfflineQueueItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeOfflineQueue(items: OfflineQueueItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(-MAX_QUEUE_ITEMS)));
  } catch {
    // ignore storage quota errors
  }
  notifyListeners();
}

export function enqueueOfflineAction(
  type: OfflineActionType,
  payload: Record<string, unknown>
): OfflineQueueItem {
  const queue = readOfflineQueue();
  const entry: OfflineQueueItem = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    payload,
    createdAt: Date.now(),
    retries: 0,
  };

  // Deduplicate rapid toggles on the exact same shopping item
  const filtered =
    type === "shopping:toggleItem"
      ? queue.filter(
          (q) =>
            !(
              q.type === "shopping:toggleItem" &&
              q.payload.listId === payload.listId &&
              q.payload.itemId === payload.itemId
            )
        )
      : queue;

  writeOfflineQueue([...filtered, entry]);
  return entry;
}

export function isProbablyOfflineError(err: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  const message = err instanceof Error ? err.message : String(err || "");
  return /failed to fetch|networkerror|network request failed|load failed|offline/i.test(
    message
  );
}

let isFlushing = false;

export async function flushOfflineQueue(
  executor: (item: OfflineQueueItem) => Promise<void>
): Promise<{ synced: number; remaining: number }> {
  if (isFlushing) {
    return { synced: 0, remaining: readOfflineQueue().length };
  }
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { synced: 0, remaining: readOfflineQueue().length };
  }

  isFlushing = true;
  let synced = 0;

  try {
    const queue = readOfflineQueue();
    const remaining: OfflineQueueItem[] = [];

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      try {
        await executor(item);
        synced++;
      } catch (err) {
        const nextRetries = (item.retries || 0) + 1;
        // Stop early on offline error and preserve FIFO order
        if (isProbablyOfflineError(err)) {
          remaining.push({ ...item, retries: nextRetries }, ...queue.slice(i + 1));
          break;
        }
        // Keep transient failures up to 3 attempts
        if (nextRetries < 3) {
          remaining.push({ ...item, retries: nextRetries });
        }
      }
    }

    writeOfflineQueue(remaining);
    return { synced, remaining: remaining.length };
  } finally {
    isFlushing = false;
  }
}

export function clearOfflineQueue(): void {
  writeOfflineQueue([]);
}
