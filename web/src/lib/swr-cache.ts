"use client";

import type { CacheDomain } from "@/server/cache/redis";
import { checkCacheVersionsAction } from "@/app/actions/cache.actions";

export type { CacheDomain };

export interface ClientCacheSnapshot<T = unknown> {
  key: string;
  domain: CacheDomain;
  version: string;
  data: T;
  updatedAt: number;
}

const STORAGE_PREFIX = "dayflow_swr_v1:";
const STORAGE_USER_KEY = "dayflow_swr_user_v1";
const VERSION_CHECK_COOLDOWN_MS = 1200;

const memorySnapshots = new Map<string, ClientCacheSnapshot<unknown>>();
const knownDomainVersions = new Map<CacheDomain, { version: string; checkedAt: number }>();

let currentUserScope = "";

// Micro-batcher so multiple queries mounting on the same page share a single Redis MGET check
let pendingDomains = new Set<CacheDomain>();
let pendingResolvers: Array<{
  resolve: (versions: Partial<Record<CacheDomain, string>>) => void;
  reject: (err: unknown) => void;
}> = [];
let flushScheduled = false;
let inFlightBatchPromise: Promise<Partial<Record<CacheDomain, string>>> | null = null;
let inFlightBatchDomains = new Set<CacheDomain>();

function getSessionStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function storageKeyFor(cacheKey: string): string {
  const scope = currentUserScope ? `${currentUserScope}:` : "";
  return `${STORAGE_PREFIX}${scope}${cacheKey}`;
}

export function setClientCacheUserScope(userId: string | null | undefined): void {
  const nextScope = (userId || "").trim();
  const storage = getSessionStorage();

  if (nextScope && currentUserScope && currentUserScope !== nextScope) {
    clearAllClientCache();
  } else if (nextScope && storage) {
    try {
      const previousStoredUser = storage.getItem(STORAGE_USER_KEY);
      if (previousStoredUser && previousStoredUser !== nextScope) {
        clearAllClientCache();
      }
      storage.setItem(STORAGE_USER_KEY, nextScope);
    } catch {
      // ignore storage quota/privacy errors
    }
  } else if (userId === null) {
    clearAllClientCache();
    if (storage) {
      try {
        storage.removeItem(STORAGE_USER_KEY);
      } catch {
        // ignore
      }
    }
  }

  currentUserScope = nextScope;
}

export function clearAllClientCache(): void {
  memorySnapshots.clear();
  knownDomainVersions.clear();
  const storage = getSessionStorage();
  if (!storage) return;
  try {
    const keysToDelete: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) {
        keysToDelete.push(k);
      }
    }
    keysToDelete.forEach((k) => storage.removeItem(k));
  } catch {
    // ignore
  }
}

export function stableClientKey(prefix: string, params?: Record<string, unknown>): string {
  if (!params) return prefix;
  const parts = Object.keys(params)
    .sort()
    .filter((k) => params[k] !== undefined && params[k] !== "")
    .map((k) => `${k}=${JSON.stringify(params[k])}`);
  return parts.length > 0 ? `${prefix}:${parts.join("&")}` : prefix;
}

export function readClientSnapshot<T>(cacheKey: string): ClientCacheSnapshot<T> | null {
  const fullKey = storageKeyFor(cacheKey);
  const mem = memorySnapshots.get(fullKey) as ClientCacheSnapshot<T> | undefined;
  if (mem) return mem;

  const storage = getSessionStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(fullKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ClientCacheSnapshot<T>;
    if (!parsed || parsed.data === undefined) return null;
    memorySnapshots.set(fullKey, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function writeClientSnapshot<T>(
  domain: CacheDomain,
  cacheKey: string,
  version: string,
  data: T
): void {
  const fullKey = storageKeyFor(cacheKey);
  const snapshot: ClientCacheSnapshot<T> = {
    key: cacheKey,
    domain,
    version,
    data,
    updatedAt: Date.now(),
  };
  memorySnapshots.set(fullKey, snapshot);

  const storage = getSessionStorage();
  if (!storage) return;
  try {
    storage.setItem(fullKey, JSON.stringify(snapshot));
  } catch {
    // Best-effort persistence: evict oldest DayFlow entry on quota error and retry once
    try {
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX)) {
          storage.removeItem(k);
          break;
        }
      }
      storage.setItem(fullKey, JSON.stringify(snapshot));
    } catch {
      // ignore if still blocked
    }
  }
}

const CLIENT_DOMAIN_CASCADE: Partial<Record<CacheDomain, CacheDomain[]>> = {
  tasks: ["tasks", "today", "analytics", "calendar", "reminders"],
  habits: ["habits", "today", "analytics", "reminders"],
  calendar: ["calendar", "today", "analytics", "reminders"],
  interviews: ["interviews", "today"],
  subscriptions: ["subscriptions", "today"],
  cashflow: ["cashflow", "today"],
  fitness: ["fitness", "today"],
  cards: ["cards"],
  credentials: ["credentials"],
  reminders: ["reminders", "today"],
  shopping: ["shopping"],
  wishlist: ["wishlist", "today"],
};

/**
 * Marks one or more domains as dirty on the client so their next check fetches updated data.
 * Existing cached data remains visible in UI (no skeleton flash) until fresh data arrives.
 */
export function invalidateClientCache(domains: CacheDomain | CacheDomain[]): void {
  const list = Array.isArray(domains) ? domains : [domains];
  const expanded = new Set<CacheDomain>();
  for (const d of list) {
    expanded.add(d);
    for (const dep of CLIENT_DOMAIN_CASCADE[d] || []) {
      expanded.add(dep);
    }
  }

  for (const domain of expanded) {
    knownDomainVersions.delete(domain);
  }

  const storage = getSessionStorage();
  memorySnapshots.forEach((snap, fullKey) => {
    if (expanded.has(snap.domain)) {
      const dirty: ClientCacheSnapshot<unknown> = {
        ...snap,
        version: "",
      };
      memorySnapshots.set(fullKey, dirty);
      if (storage) {
        try {
          storage.setItem(fullKey, JSON.stringify(dirty));
        } catch {
          // ignore
        }
      }
    }
  });
}

async function flushVersionChecks(): Promise<void> {
  flushScheduled = false;
  const domainsToFetch = Array.from(pendingDomains);
  const resolvers = pendingResolvers;
  pendingDomains = new Set();
  pendingResolvers = [];

  if (domainsToFetch.length === 0) return;

  try {
    const reqSet = new Set(domainsToFetch);
    inFlightBatchDomains = reqSet;
    const promise = checkCacheVersionsAction(domainsToFetch).then((res) => res.versions);
    inFlightBatchPromise = promise;
    const versions = await promise;
    const now = Date.now();
    for (const d of domainsToFetch) {
      const v = versions[d];
      if (v) {
        knownDomainVersions.set(d, { version: v, checkedAt: now });
      }
    }
    resolvers.forEach((r) => r.resolve(versions));
  } catch (err) {
    resolvers.forEach((r) => r.reject(err));
  } finally {
    inFlightBatchPromise = null;
    inFlightBatchDomains = new Set();
  }
}

export async function fetchServerDomainVersion(
  domain: CacheDomain,
  options?: { bypassCooldown?: boolean }
): Promise<string | null> {
  if (!options?.bypassCooldown) {
    const recent = knownDomainVersions.get(domain);
    if (recent && Date.now() - recent.checkedAt < VERSION_CHECK_COOLDOWN_MS) {
      return recent.version;
    }
  }

  if (inFlightBatchPromise && inFlightBatchDomains.has(domain)) {
    try {
      const batch = await inFlightBatchPromise;
      return batch[domain] || null;
    } catch {
      return null;
    }
  }

  return new Promise<string | null>((resolve) => {
    pendingDomains.add(domain);
    pendingResolvers.push({
      resolve: (versions) => resolve(versions[domain] || null),
      reject: () => resolve(null),
    });

    if (!flushScheduled) {
      flushScheduled = true;
      setTimeout(() => {
        void flushVersionChecks();
      }, 16);
    }
  });
}

export function haveSameSerializedContent(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a === undefined || b === undefined) return false;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

/**
 * Core helper for React Query hooks & custom dashboards:
 * 1. If a cached snapshot exists for `cacheKey`, checks the lightweight Redis version once in background.
 * 2. If Redis version matches cached version (and not forced), returns cached `snapshot.data` WITHOUT
 *    calling `fetcher()` or altering UI reference!
 * 3. Only calls `fetcher()` when there is no cached snapshot or Redis reports a newer version.
 */
export async function checkAndFetchVersioned<T>(
  domain: CacheDomain,
  cacheKey: string,
  fetcher: () => Promise<T>,
  options?: { force?: boolean; bypassCooldown?: boolean }
): Promise<{ data: T; fromCache: boolean; changed: boolean; version: string }> {
  const snapshot = readClientSnapshot<T>(cacheKey);
  const serverVersion = await fetchServerDomainVersion(domain, {
    bypassCooldown: options?.force || options?.bypassCooldown,
  });

  if (
    !options?.force &&
    snapshot &&
    snapshot.version &&
    serverVersion &&
    snapshot.version === serverVersion
  ) {
    return {
      data: snapshot.data,
      fromCache: true,
      changed: false,
      version: serverVersion,
    };
  }

  const freshData = await fetcher();
  const effectiveVersion = serverVersion || snapshot?.version || String(Date.now());
  const changed = !snapshot || !haveSameSerializedContent(snapshot.data, freshData);

  writeClientSnapshot(domain, cacheKey, effectiveVersion, freshData);

  if (!changed && snapshot) {
    return {
      data: snapshot.data,
      fromCache: false,
      changed: false,
      version: effectiveVersion,
    };
  }

  return {
    data: freshData,
    fromCache: false,
    changed: true,
    version: effectiveVersion,
  };
}
