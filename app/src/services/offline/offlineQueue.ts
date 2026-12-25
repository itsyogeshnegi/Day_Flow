import * as SecureStore from "expo-secure-store";
import { ApiClient } from "@/services/api/client";

export type MobileOfflineActionType =
  | "shopping:toggleItem"
  | "shopping:addItem"
  | "shopping:removeItem";

export interface MobileOfflineQueueItem {
  id: string;
  type: MobileOfflineActionType;
  payload: Record<string, any>;
  createdAt: number;
}

const QUEUE_KEY = "dayflow_mobile_offline_queue_v1";
const MAX_ITEMS = 50;

export async function readMobileOfflineQueue(): Promise<MobileOfflineQueueItem[]> {
  try {
    const raw = await SecureStore.getItemAsync(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeMobileOfflineQueue(items: MobileOfflineQueueItem[]): Promise<void> {
  try {
    await SecureStore.setItemAsync(QUEUE_KEY, JSON.stringify(items.slice(-MAX_ITEMS)));
  } catch {
    // ignore quota errors
  }
}

export async function enqueueMobileOfflineAction(
  type: MobileOfflineActionType,
  payload: Record<string, any>
): Promise<void> {
  const queue = await readMobileOfflineQueue();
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

  await writeMobileOfflineQueue([
    ...filtered,
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      payload,
      createdAt: Date.now(),
    },
  ]);
}

export async function flushMobileOfflineQueue(): Promise<{ synced: number; remaining: number }> {
  const queue = await readMobileOfflineQueue();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  let synced = 0;
  const remaining: MobileOfflineQueueItem[] = [];

  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    try {
      if (item.type === "shopping:toggleItem") {
        await ApiClient.patch(`/shopping/${item.payload.listId}`, {
          action: "toggleItem",
          itemId: item.payload.itemId,
          checked: item.payload.checked,
        });
      } else if (item.type === "shopping:addItem") {
        await ApiClient.patch(`/shopping/${item.payload.listId}`, {
          action: "addItem",
          item: {
            name: item.payload.name,
            quantity: item.payload.quantity || "",
            estimatedPrice: item.payload.estimatedPrice ?? null,
          },
        });
      } else if (item.type === "shopping:removeItem") {
        await ApiClient.patch(`/shopping/${item.payload.listId}`, {
          action: "removeItem",
          itemId: item.payload.itemId,
        });
      }
      synced++;
    } catch {
      remaining.push(...queue.slice(i));
      break;
    }
  }

  await writeMobileOfflineQueue(remaining);
  return { synced, remaining: remaining.length };
}
