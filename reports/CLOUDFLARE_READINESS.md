# Cloudflare Workers & OpenNext Deployment Readiness Report

**Date:** 2026-11-30  
**Target Environment:** Cloudflare Workers **Free Plan** (`10 ms` CPU time limit per request, `128 MB` RAM, `50` subrequests, `100,000` requests/day) using OpenNext (`@opennextjs/cloudflare`).

---

## 1. Current Project Readiness Audit

| Requirement | Current State | Status |
|---|---|---|
| **Next.js Version** | `next@14.2.23` (`web/package.json`) | **Adapter Check Needed:** `@opennextjs/cloudflare` primarily targets Next.js `14.2+` / `15.x` / `16.x`; verify exact adapter version or plan Next.js `15/16` upgrade. |
| **OpenNext / Wrangler Config** | No `open-next.config.ts` or `wrangler.toml` exists in repo yet. | **Not Configured** (requires setup & `nodejs_compat` compatibility flag). |
| **Image Optimization (`next/image`)** | Configured `images.remotePatterns` allowlist in `web/next.config.js`. | **Needs `unoptimized: true` or Cloudflare Images loader** on Workers Free Plan (`sharp` native binary does not run inside Workers). |
| **Middleware Runtime** | `web/src/middleware.ts` uses pure Web Crypto (`crypto.subtle`) — **0 Node.js built-ins**. | **Workers Edge Ready** (`62.6 kB` compiled middleware). |
| **MongoDB Atlas Driver (`mongoose@8.8.4`)** | Uses `connectToDatabase()` (`web/src/server/db/mongodb.ts`) with `maxPoolSize: 2` when `CLOUDFLARE_WORKERS` is set + fast timeouts (`5s` connect, `20s` socket). | **Caution on Workers Free Plan** (see below). |
| **Password Hashing (`scrypt`)** | Uses Node `crypto.scrypt` (64-byte key, N=16384) in `web/src/lib/session.ts`. | **CPU Risk on Free Plan** (`10 ms` CPU budget). |

---

## 2. Critical Constraints for Cloudflare Workers Free Plan

### A. 10 ms CPU Budget vs. `crypto.scrypt` & SSR
- **Measured Risk:** Node's `crypto.scrypt` with default cost (`N=16384`) typically consumes **25ms–80ms+ CPU time** per login/registration call (observed ~240ms in local unit test including test setup), which **exceeds the Cloudflare Workers Free Plan 10ms CPU limit** (`Error 1102: Worker exceeded CPU time limit`).
- **Recommendation:** Upgrade to Workers **Paid Plan** ($5/mo, up to 30s CPU / 50ms default CPU, extendable) **or** offload auth/hashing to Clerk (managed external auth already supported by `middleware.ts` and `auth.ts`) or PBKDF2 via Web Crypto hardware acceleration / Argon2 micro-service.

### B. Mongoose TCP Connections in Stateless Workers Isolates
- **Constraint:** Traditional `global.mongooseCache` persists only within a warm Worker isolate; new isolates open new TLS/SCRAM handshakes to MongoDB Atlas, which can approach cold-start subrequest/CPU budgets.
- **Prepared Optimization:** Added `CLOUDFLARE_WORKERS` detection in `web/src/server/db/mongodb.ts` capping `maxPoolSize: 2`, `minPoolSize: 0`, `connectTimeoutMS: 5000`, `maxIdleTimeMS: 30000`.
- **Long-Term Architecture Options (if deploying directly on Workers):**
  1. Use **Cloudflare Hyperdrive** or a lightweight Node/Atlas proxy if latency spikes occur, OR
  2. Switch to MongoDB's **native `mongodb` driver** with minimal connection pool (`maxPoolSize: 1`) behind `nodejs_compat` (lighter bundle & lower CPU hydration overhead than Mongoose ODM schemas), OR
  3. Deploy Next.js + Mongoose on a Node.js host (Vercel / Railway / Fly.io / Render) if keeping Mongoose ODM without refactoring.

### C. In-Memory Rate Limiter (`web/src/server/utils/rate-limit.ts`)
- In-memory `Map` does not share state across Cloudflare edge POPs/isolates.
- **Recommendation:** Bind a **Cloudflare KV** / **Durable Object** / **Cloudflare Rate Limiting** rule at the edge before going live on Workers.

---

## 3. Pre-Deployment Checklist for Cloudflare OpenNext

1. Install `@opennextjs/cloudflare` and `wrangler` (requires user approval before adding dependencies).
2. Add `wrangler.toml` with `compatibility_flags = ["nodejs_compat"]` and `compatibility_date = "2024-09-23"` (or newer).
3. Add `images: { unoptimized: true }` (or custom Cloudflare Images loader) in `web/next.config.js`.
4. Set secrets via `wrangler secret put`: `MONGODB_URI`, `AUTH_SESSION_SECRET`, `CARD_ENCRYPTION_KEY`, and optionally `CLERK_SECRET_KEY`.
5. Test locally via `npx wrangler dev` / `npm run preview` before production push.
