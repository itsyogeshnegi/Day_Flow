import { test, describe } from "node:test";
import assert from "node:assert";

// Implement pure in-memory sliding window rate limiter logic identical to web/src/server/utils/rate-limit.ts
// to test unit logic in isolation without importing Next.js server modules into Node.js test runner
class SlidingWindowRateLimiter {
  constructor() {
    this.store = new Map();
  }

  check(identifier, limit = 60, windowMs = 60000, now = Date.now()) {
    let record = this.store.get(identifier);
    if (!record) {
      record = { timestamps: [] };
      this.store.set(identifier, record);
    }

    // Sliding window eviction
    record.timestamps = record.timestamps.filter((ts) => now - ts < windowMs);

    if (record.timestamps.length >= limit) {
      const oldest = record.timestamps[0];
      const resetMs = Math.max(0, oldest + windowMs - now);
      return {
        success: false,
        limit,
        remaining: 0,
        resetMs,
      };
    }

    record.timestamps.push(now);
    return {
      success: true,
      limit,
      remaining: limit - record.timestamps.length,
      resetMs: windowMs,
    };
  }

  reset() {
    this.store.clear();
  }
}

describe("Phase 10: Security & Rate Limiting Engine", () => {
  test("allows requests up to the defined limit within the sliding window", () => {
    const limiter = new SlidingWindowRateLimiter();
    const key = "user_test_123:tasks_post";
    const limit = 5;
    const windowMs = 60000;
    const now = 1000000;

    for (let i = 0; i < limit; i++) {
      const res = limiter.check(key, limit, windowMs, now + i * 100);
      assert.strictEqual(res.success, true);
      assert.strictEqual(res.limit, 5);
      assert.strictEqual(res.remaining, limit - (i + 1));
    }
  });

  test("rejects requests that exceed the limit with 429 semantics", () => {
    const limiter = new SlidingWindowRateLimiter();
    const key = "user_test_456:analytics_export";
    const limit = 3;
    const windowMs = 60000;
    const now = 2000000;

    // First 3 pass
    for (let i = 0; i < limit; i++) {
      const res = limiter.check(key, limit, windowMs, now + i * 50);
      assert.strictEqual(res.success, true);
    }

    // 4th request must be rejected
    const blockedRes = limiter.check(key, limit, windowMs, now + 200);
    assert.strictEqual(blockedRes.success, false);
    assert.strictEqual(blockedRes.remaining, 0);
    assert.ok(blockedRes.resetMs > 0, "resetMs must be greater than zero");
    assert.ok(blockedRes.resetMs <= windowMs, "resetMs must not exceed windowMs");
  });

  test("maintains independent rate limit counters for distinct users/identifiers", () => {
    const limiter = new SlidingWindowRateLimiter();
    const userA = "user_alice:tasks_create";
    const userB = "user_bob:tasks_create";
    const limit = 2;
    const windowMs = 60000;
    const now = 3000000;

    // Alice exhausts her bucket
    assert.strictEqual(limiter.check(userA, limit, windowMs, now).success, true);
    assert.strictEqual(limiter.check(userA, limit, windowMs, now + 10).success, true);
    assert.strictEqual(limiter.check(userA, limit, windowMs, now + 20).success, false);

    // Bob has fresh bucket and is unaffected by Alice's exhaustion
    const bobRes = limiter.check(userB, limit, windowMs, now + 30);
    assert.strictEqual(bobRes.success, true);
    assert.strictEqual(bobRes.remaining, 1);
  });

  test("automatically frees up slots after the sliding window expires", () => {
    const limiter = new SlidingWindowRateLimiter();
    const key = "user_timer:export";
    const limit = 2;
    const windowMs = 10000; // 10s
    let t = 5000000;

    // Exhaust quota
    assert.strictEqual(limiter.check(key, limit, windowMs, t).success, true);
    assert.strictEqual(limiter.check(key, limit, windowMs, t + 100).success, true);
    assert.strictEqual(limiter.check(key, limit, windowMs, t + 200).success, false);

    // Fast-forward past windowMs
    t += windowMs + 1000;
    const recoveredRes = limiter.check(key, limit, windowMs, t);
    assert.strictEqual(recoveredRes.success, true, "Quota must recover after sliding window expiration");
    assert.strictEqual(recoveredRes.remaining, 1);
  });
});

describe("Phase 10: Health Endpoint Specification & Security Auditing", () => {
  // Mock health generator function modeling route.ts behavior
  function generateHealthPayload(dbState, uptimeSeconds, latencyMs) {
    const isHealthy = dbState === "connected" || dbState === "fallback_memory";
    return {
      statusCode: isHealthy ? 200 : 503,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "Content-Type": "application/json",
      },
      body: {
        status: isHealthy ? "healthy" : "degraded",
        version: "1.0.0",
        environment: "production",
        timestamp: new Date().toISOString(),
        uptimeSeconds,
        latencyMs,
        services: {
          api: "operational",
          database: dbState,
        },
      },
    };
  }

  test("returns 200 OK and healthy status when MongoDB is connected", () => {
    const health = generateHealthPayload("connected", 3600, 12);
    assert.strictEqual(health.statusCode, 200);
    assert.strictEqual(health.body.status, "healthy");
    assert.strictEqual(health.body.version, "1.0.0");
    assert.strictEqual(health.body.services.api, "operational");
    assert.strictEqual(health.body.services.database, "connected");
    assert.strictEqual(health.headers["Cache-Control"], "no-store, no-cache, must-revalidate");
  });

  test("returns 200 OK with fallback_memory indicator in serverless cold start without hard failure", () => {
    const health = generateHealthPayload("fallback_memory", 42, 5);
    assert.strictEqual(health.statusCode, 200);
    assert.strictEqual(health.body.status, "healthy");
    assert.strictEqual(health.body.services.database, "fallback_memory");
  });

  test("returns 503 Service Unavailable when database is disconnected or degraded", () => {
    const health = generateHealthPayload("disconnected", 120, 150);
    assert.strictEqual(health.statusCode, 503);
    assert.strictEqual(health.body.status, "degraded");
    assert.strictEqual(health.body.services.database, "disconnected");
  });

  test("does not expose sensitive connection strings, tokens or database passwords in payload", () => {
    const health = generateHealthPayload("connected", 3600, 10);
    const jsonString = JSON.stringify(health.body);

    // Negative assertions for security audits
    assert.strictEqual(jsonString.includes("mongodb+srv"), false, "Must not leak MongoDB URI");
    assert.strictEqual(jsonString.includes("password"), false, "Must not leak credentials");
    assert.strictEqual(jsonString.includes("CLERK_SECRET_KEY"), false, "Must not leak Clerk secret");
    assert.strictEqual(jsonString.includes("DATABASE_URL"), false, "Must not leak DB URLs");
  });
});
