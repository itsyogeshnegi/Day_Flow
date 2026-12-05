"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  CacheDomain,
  checkAndFetchVersioned,
  invalidateClientCache,
  readClientSnapshot,
} from "@/lib/swr-cache";

interface UseVersionedDataOptions<T> {
  domain: CacheDomain;
  cacheKey: string;
  fetcher: () => Promise<T>;
  enabled?: boolean;
  onData?: (data: T) => void;
  onError?: (err: Error) => void;
}

/**
 * Stale-While-Revalidate hook backed by Redis domain versions:
 * - Immediately restores cached data (zero skeleton loader on route switches back to this view).
 * - Checks domain version in background once per mount / key change.
 * - Updates component state ONLY if server version & data actually changed.
 */
export function useVersionedData<T>({
  domain,
  cacheKey,
  fetcher,
  enabled = true,
  onData,
  onError,
}: UseVersionedDataOptions<T>) {
  const initialSnap = enabled ? readClientSnapshot<T>(cacheKey) : null;
  const [data, setData] = useState<T | undefined>(initialSnap?.data);
  const [isLoading, setIsLoading] = useState<boolean>(enabled && initialSnap === null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const fetcherRef = useRef(fetcher);
  const onDataRef = useRef(onData);
  const onErrorRef = useRef(onError);
  const dataRef = useRef(data);
  const activeKeyRef = useRef(cacheKey);

  useEffect(() => {
    fetcherRef.current = fetcher;
  }, [fetcher]);

  useEffect(() => {
    onDataRef.current = onData;
  }, [onData]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    activeKeyRef.current = cacheKey;
  }, [cacheKey]);

  const loadOrVerify = useCallback(
    async (force = false) => {
      if (!enabled) {
        setIsLoading(false);
        return;
      }

      const targetKey = cacheKey;
      const snap = readClientSnapshot<T>(targetKey);
      if (!snap && dataRef.current === undefined) {
        setIsLoading(true);
      } else {
        if (snap && snap.data !== dataRef.current && !force) {
          setData(snap.data);
          onDataRef.current?.(snap.data);
        }
        setIsLoading(false);
        setIsRefreshing(true);
      }

      try {
        const res = await checkAndFetchVersioned<T>(
          domain,
          targetKey,
          () => fetcherRef.current(),
          { force }
        );

        if (activeKeyRef.current !== targetKey) return;

        if (res.changed || dataRef.current === undefined) {
          setData(res.data);
          onDataRef.current?.(res.data);
        }
      } catch (err) {
        if (activeKeyRef.current !== targetKey) return;
        const normalized = err instanceof Error ? err : new Error(String(err));
        onErrorRef.current?.(normalized);
      } finally {
        if (activeKeyRef.current === targetKey) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [domain, cacheKey, enabled]
  );

  // Synchronously swap to snapshot when key changes (e.g. changing month/date/filter)
  useEffect(() => {
    if (!enabled) return;
    const snap = readClientSnapshot<T>(cacheKey);
    if (snap) {
      setData(snap.data);
      setIsLoading(false);
      onDataRef.current?.(snap.data);
    } else {
      setIsLoading(true);
    }
    void loadOrVerify(false);
  }, [cacheKey, enabled, loadOrVerify]);

  const refresh = useCallback(
    async (options?: { invalidate?: boolean }) => {
      if (options?.invalidate !== false) {
        invalidateClientCache(domain);
      }
      await loadOrVerify(true);
    },
    [domain, loadOrVerify]
  );

  return {
    data,
    isLoading,
    isRefreshing,
    refresh,
  };
}
