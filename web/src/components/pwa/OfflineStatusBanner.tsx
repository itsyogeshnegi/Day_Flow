"use client";

import React, { useEffect, useState, useCallback } from "react";
import { WifiOff, RefreshCw, CloudUpload } from "lucide-react";
import {
  flushOfflineQueue,
  readOfflineQueue,
  subscribeOfflineQueue,
  OfflineQueueItem,
} from "@/lib/offline-queue";
import { ShoppingApiClient } from "@/features/shopping/services/shopping.api";
import { invalidateClientCache } from "@/lib/swr-cache";

async function executeOfflineItem(item: OfflineQueueItem): Promise<void> {
  if (item.type === "shopping:toggleItem") {
    await ShoppingApiClient.toggleItem(
      String(item.payload.listId),
      String(item.payload.itemId),
      Boolean(item.payload.checked)
    );
    return;
  }
  if (item.type === "shopping:addItem") {
    await ShoppingApiClient.addItem(String(item.payload.listId), {
      name: String(item.payload.name),
      quantity: item.payload.quantity ? String(item.payload.quantity) : "",
      estimatedPrice:
        item.payload.estimatedPrice != null ? Number(item.payload.estimatedPrice) : null,
    });
    return;
  }
  if (item.type === "shopping:removeItem") {
    await ShoppingApiClient.removeItem(
      String(item.payload.listId),
      String(item.payload.itemId)
    );
  }
}

export function OfflineStatusBanner() {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const syncQueue = useCallback(async () => {
    const queue = readOfflineQueue();
    if (queue.length === 0) return;
    setSyncing(true);
    try {
      const res = await flushOfflineQueue(executeOfflineItem);
      if (res.synced > 0) {
        invalidateClientCache("shopping");
        window.dispatchEvent(new CustomEvent("dayflow-offline-synced"));
      }
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);
    setPendingCount(readOfflineQueue().length);

    const unsubscribe = subscribeOfflineQueue(() => {
      setPendingCount(readOfflineQueue().length);
    });

    const handleOnline = () => {
      setIsOnline(true);
      void syncQueue();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    if (navigator.onLine && readOfflineQueue().length > 0) {
      void syncQueue();
    }

    return () => {
      unsubscribe();
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [syncQueue]);

  if (isOnline && pendingCount === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-border bg-secondary/90 px-4 sm:px-7 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
    >
      <div className="flex items-center gap-2 text-foreground">
        {!isOnline ? (
          <>
            <WifiOff className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            <span>
              You are offline.
              {pendingCount > 0
                ? ` ${pendingCount} change${pendingCount === 1 ? "" : "s"} queued to sync when back online.`
                : " Shopping check-offs will save locally and sync automatically."}
            </span>
          </>
        ) : (
          <>
            <CloudUpload className="h-3.5 w-3.5 text-sky-400 shrink-0" />
            <span>
              {syncing
                ? "Syncing offline changes..."
                : `${pendingCount} offline change${pendingCount === 1 ? "" : "s"} waiting to sync.`}
            </span>
          </>
        )}
      </div>

      {isOnline && pendingCount > 0 && (
        <button
          type="button"
          onClick={() => void syncQueue()}
          disabled={syncing}
          className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:bg-muted transition-colors disabled:opacity-60"
        >
          <RefreshCw className={`h-3 w-3 ${syncing ? "animate-spin" : ""}`} />
          <span>{syncing ? "Syncing..." : "Sync Now"}</span>
        </button>
      )}
    </div>
  );
}
