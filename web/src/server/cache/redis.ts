import Redis from "ioredis";

export type CacheDomain =
  | "tasks"
  | "habits"
  | "calendar"
  | "interviews"
  | "subscriptions"
  | "cashflow"
  | "fitness"
  | "cards"
  | "credentials"
  | "analytics"
  | "today"
  | "reminders"
  | "shopping"
  | "wishlist";

const ALL_CACHE_DOMAINS: CacheDomain[] = [
  "tasks",
  "habits",
  "calendar",
  "interviews",
  "subscriptions",
  "cashflow",
  "fitness",
  "cards",
  "credentials",
  "analytics",
  "today",
  "reminders",
  "shopping",
  "wishlist",
];

interface MemoryCacheEntry {
  value: string;
  expiresAt: number | null;
}

interface CacheGlobalState {
  redisClient: Redis | null;
  redisFailedAt: number;
  memoryStore: Map<string, MemoryCacheEntry>;
  seqCounter: number;
}

const globalForCache = globalThis as unknown as {
  __dayflowCacheState?: CacheGlobalState;
};

function getCacheState(): CacheGlobalState {
  if (!globalForCache.__dayflowCacheState) {
    globalForCache.__dayflowCacheState = {
      redisClient: null,
      redisFailedAt: 0,
      memoryStore: new Map<string, MemoryCacheEntry>(),
      seqCounter: 0,
    };
  }
  return globalForCache.__dayflowCacheState;
}

const REDIS_RETRY_COOLDOWN_MS = 30_000;
const KEY_PREFIX = "df";
const DEFAULT_DATA_TTL_SECONDS = 300;
const VERSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export function getConfiguredRedisUrl(): string | null {
  const url = process.env.REDIS_URL || process.env.KV_URL || "";
  return url.trim() ? url.trim() : null;
}

export function isRedisConfigured(): boolean {
  return getConfiguredRedisUrl() !== null;
}

export function getRedisClient(): Redis | null {
  const url = getConfiguredRedisUrl();
  if (!url) return null;

  const state = getCacheState();
  if (state.redisFailedAt > 0 && Date.now() - state.redisFailedAt < REDIS_RETRY_COOLDOWN_MS) {
    return null;
  }

  if (!state.redisClient) {
    const isTls = url.startsWith("rediss://");
    const client = new Redis(url, {
      maxRetriesPerRequest: 1,
      connectTimeout: 2500,
      commandTimeout: 2000,
      enableOfflineQueue: false,
      lazyConnect: true,
      retryStrategy: (times) => (times > 2 ? null : Math.min(times * 200, 1000)),
      ...(isTls ? { tls: { rejectUnauthorized: false } } : {}),
    });

    client.on("error", () => {
      state.redisFailedAt = Date.now();
    });

    client.on("ready", () => {
      state.redisFailedAt = 0;
    });

    state.redisClient = client;
  }

  return state.redisClient;
}

async function ensureConnectedRedis(): Promise<Redis | null> {
  const client = getRedisClient();
  if (!client) return null;
  const state = getCacheState();
  try {
    if (client.status === "wait" || client.status === "close" || client.status === "end") {
      await client.connect();
    }
    return client;
  } catch {
    state.redisFailedAt = Date.now();
    return null;
  }
}

function nextVersionToken(): string {
  const state = getCacheState();
  state.seqCounter = (state.seqCounter + 1) % 100_000;
  const rand = Math.random().toString(36).slice(2, 6);
  return `${Date.now()}-${state.seqCounter}-${rand}`;
}

function memoryGet(key: string): string | null {
  const store = getCacheState().memoryStore;
  const entry = store.get(key);
  if (!entry) return null;
  if (entry.expiresAt !== null && entry.expiresAt <= Date.now()) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

function memorySet(key: string, value: string, ttlSeconds?: number): void {
  const store = getCacheState().memoryStore;
  // Guard unbounded memory growth in long-lived instances
  if (store.size > 2000) {
    const firstKey = store.keys().next().value;
    if (firstKey) store.delete(firstKey);
  }
  store.set(key, {
    value,
    expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null,
  });
}

function versionRedisKey(userId: string, domain: CacheDomain): string {
  return `${KEY_PREFIX}:v:${userId}:${domain}`;
}

function dataRedisKey(
  userId: string,
  domain: CacheDomain,
  version: string,
  cacheKey: string
): string {
  return `${KEY_PREFIX}:d:${userId}:${domain}:${version}:${cacheKey}`;
}

/**
 * Returns the current version token for a user's domain.
 * Initializes one if missing so subsequent checks remain deterministic until a mutation occurs.
 */
export async function getDomainVersion(userId: string, domain: CacheDomain): Promise<string> {
  const key = versionRedisKey(userId, domain);
  const redis = await ensureConnectedRedis();

  if (redis) {
    try {
      const existing = await redis.get(key);
      if (existing) {
        memorySet(key, existing, VERSION_TTL_SECONDS);
        return existing;
      }
      const created = nextVersionToken();
      await redis.set(key, created, "EX", VERSION_TTL_SECONDS, "NX");
      const confirmed = (await redis.get(key)) || created;
      memorySet(key, confirmed, VERSION_TTL_SECONDS);
      return confirmed;
    } catch {
      getCacheState().redisFailedAt = Date.now();
    }
  }

  const mem = memoryGet(key);
  if (mem) return mem;
  const created = nextVersionToken();
  memorySet(key, created, VERSION_TTL_SECONDS);
  return created;
}

/**
 * Fetches version tokens for multiple domains in a single Redis MGET round-trip.
 */
export async function getDomainVersions(
  userId: string,
  domains: CacheDomain[] = ALL_CACHE_DOMAINS
): Promise<Partial<Record<CacheDomain, string>>> {
  const uniqueDomains = Array.from(new Set(domains));
  if (uniqueDomains.length === 0) return {};

  const keys = uniqueDomains.map((d) => versionRedisKey(userId, d));
  const result: Partial<Record<CacheDomain, string>> = {};
  const redis = await ensureConnectedRedis();

  if (redis) {
    try {
      const values = await redis.mget(...keys);
      const missingIndices: number[] = [];
      values.forEach((val, idx) => {
        if (val) {
          result[uniqueDomains[idx]] = val;
          memorySet(keys[idx], val, VERSION_TTL_SECONDS);
        } else {
          missingIndices.push(idx);
        }
      });

      if (missingIndices.length > 0) {
        const pipeline = redis.pipeline();
        const generated: string[] = [];
        for (const idx of missingIndices) {
          const token = nextVersionToken();
          generated.push(token);
          pipeline.set(keys[idx], token, "EX", VERSION_TTL_SECONDS, "NX");
          pipeline.get(keys[idx]);
        }
        const pipeRes = await pipeline.exec();
        missingIndices.forEach((origIdx, j) => {
          const getReply = pipeRes?.[j * 2 + 1];
          const confirmed =
            getReply && !getReply[0] && typeof getReply[1] === "string"
              ? getReply[1]
              : generated[j];
          result[uniqueDomains[origIdx]] = confirmed;
          memorySet(keys[origIdx], confirmed, VERSION_TTL_SECONDS);
        });
      }
      return result;
    } catch {
      getCacheState().redisFailedAt = Date.now();
    }
  }

  for (let i = 0; i < uniqueDomains.length; i++) {
    const domain = uniqueDomains[i];
    const key = keys[i];
    let ver = memoryGet(key);
    if (!ver) {
      ver = nextVersionToken();
      memorySet(key, ver, VERSION_TTL_SECONDS);
    }
    result[domain] = ver;
  }
  return result;
}

const DOMAIN_CASCADE: Partial<Record<CacheDomain, CacheDomain[]>> = {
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
 * Bumps the version token(s) for a domain (and its coupled views like `today` / `analytics`)
 * so both Redis payload keys and client SWR snapshots know fresh data is needed.
 */
export async function bumpDomainVersion(
  userId: string,
  domains: CacheDomain | CacheDomain[],
  options?: { cascade?: boolean }
): Promise<string[]> {
  const inputList = Array.isArray(domains) ? domains : [domains];
  const expanded = new Set<CacheDomain>();
  const shouldCascade = options?.cascade !== false;

  for (const domain of inputList) {
    expanded.add(domain);
    if (shouldCascade && DOMAIN_CASCADE[domain]) {
      for (const dep of DOMAIN_CASCADE[domain]!) {
        expanded.add(dep);
      }
    }
  }

  const targetDomains = Array.from(expanded);
  const newTokens = targetDomains.map(() => nextVersionToken());

  targetDomains.forEach((domain, idx) => {
    memorySet(versionRedisKey(userId, domain), newTokens[idx], VERSION_TTL_SECONDS);
  });

  const redis = await ensureConnectedRedis();
  if (redis && targetDomains.length > 0) {
    try {
      const pipeline = redis.pipeline();
      targetDomains.forEach((domain, idx) => {
        pipeline.set(versionRedisKey(userId, domain), newTokens[idx], "EX", VERSION_TTL_SECONDS);
      });
      await pipeline.exec();
    } catch {
      getCacheState().redisFailedAt = Date.now();
    }
  }

  return newTokens;
}

/**
 * Reads cached serialized JSON for `(userId, domain, cacheKey)` scoped under the current domain version,
 * or computes + caches `loader()` if not present.
 */
export async function withVersionedCache<T>(
  userId: string,
  domain: CacheDomain,
  cacheKey: string,
  loader: () => Promise<T>,
  ttlSeconds = DEFAULT_DATA_TTL_SECONDS
): Promise<T> {
  const version = await getDomainVersion(userId, domain);
  const dKey = dataRedisKey(userId, domain, version, cacheKey);

  const redis = await ensureConnectedRedis();
  if (redis) {
    try {
      const cachedRaw = await redis.get(dKey);
      if (cachedRaw !== null) {
        return JSON.parse(cachedRaw) as T;
      }
    } catch {
      getCacheState().redisFailedAt = Date.now();
    }
  } else {
    const memRaw = memoryGet(dKey);
    if (memRaw !== null) {
      return JSON.parse(memRaw) as T;
    }
  }

  const fresh = await loader();
  try {
    const serialized = JSON.stringify(fresh);
    memorySet(dKey, serialized, ttlSeconds);
    if (redis) {
      await redis.set(dKey, serialized, "EX", ttlSeconds).catch(() => {
        getCacheState().redisFailedAt = Date.now();
      });
    }
  } catch {
    // Non-serializable edge values bypass caching cleanly
  }
  return fresh;
}

/**
 * Normalizes query parameters into a stable cache key string.
 */
export function stableCacheKey(prefix: string, params?: Record<string, unknown>): string {
  if (!params) return prefix;
  const sortedEntries = Object.keys(params)
    .sort()
    .filter((k) => params[k] !== undefined && params[k] !== "")
    .map((k) => `${k}=${JSON.stringify(params[k])}`);
  return sortedEntries.length > 0 ? `${prefix}:${sortedEntries.join("&")}` : prefix;
}

export async function __resetMemoryCacheForTests(): Promise<void> {
  const state = getCacheState();
  state.memoryStore.clear();
  state.seqCounter = 0;
}
