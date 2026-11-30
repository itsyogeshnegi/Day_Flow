# DayFlow System Architecture & Topology

## 1. Architectural Philosophy & Overview

**DayFlow** is a production-grade, enterprise-ready unified personal productivity and technical career acceleration platform. The system is architected as an integrated, multi-platform monorepo consisting of:

- **Web Application (`@dayflow/web`)**: Next.js 14 (App Router) progressive web application, serving server-side rendered and client-side interactive experiences along with edge/node API route handlers.
- **Mobile Application (`@dayflow/app`)**: React Native 0.76.7 / Expo SDK 52 mobile application targeting iOS and Android with unified business logic and native capabilities (background state recovery, native push notifications, secure hardware keystore).
- **Core Persistence**: Cloud MongoDB with Mongoose ODM utilizing multi-tenant partitioning, compound indexed access paths, and aggregation pipelines.
- **Authentication & Identity**: Clerk Authentication with JWT token verification on both web and native platforms.

```mermaid
graph TD
    subgraph Client Layer
        Web["Next.js 14 Web Client<br/>(Tailwind CSS + TanStack Query)"]
        Mobile["React Native Expo Mobile Client<br/>(Expo SDK 52 + SecureStore)"]
    end

    subgraph Authentication
        Clerk["Clerk Identity Provider<br/>(JWT + Session Management)"]
    end

    subgraph API & Backend
        APIGateway["Next.js 14 API Route Handlers<br/>(/api/v1/* & /api/health)"]
        RateLimiter["Sliding Window Rate Limiter"]
        AuthMiddleware["Clerk Auth & Multi-Tenant Context Guard"]
    end

    subgraph Persistence Layer
        Mongoose["Mongoose ODM (Strict Schemas & Compound Indexes)"]
        MongoDB[("MongoDB Database<br/>Tenant Partitioned by userId")]
    end

    Web -->|Bearer JWT / Cookies| APIGateway
    Mobile -->|Bearer JWT Auth Header| APIGateway
    Web -.->|Authentication| Clerk
    Mobile -.->|Authentication & PKCE| Clerk

    APIGateway --> RateLimiter
    RateLimiter --> AuthMiddleware
    AuthMiddleware --> Mongoose
    Mongoose --> MongoDB
```

---

## 2. Monorepo Structure

The repository is managed via standard NPM Workspaces (`npm` version 10+), maintaining complete module isolation without duplicate dependencies:

```
DayFlow/
├── .github/
│   └── workflows/
│       └── ci.yml               # Automated CI (lint, typecheck, test, build)
├── app/                         # @dayflow/app: React Native Expo Mobile App
│   ├── app/                     # Expo Router 4 file-based navigation routes
│   │   ├── (auth)/              # Sign-in & sign-up flows
│   │   ├── (tabs)/              # Core 5 bottom tabs: Today, Tasks, Calendar, Focus, More
│   │   ├── habits/              # Habit tracking & streak management
│   │   ├── notes/               # Interview notes & Question bank revision
│   │   ├── analytics/           # Productivity analytics & scoring
│   │   └── settings/            # Preferences, themes, sync status
│   ├── src/
│   │   ├── components/ui/       # Reusable mobile design system components
│   │   ├── hooks/               # TanStack query & mutation hooks
│   │   ├── services/            # API client, Clerk tokenCache, notifications
│   │   ├── theme/               # Light/Dark token system and ThemeContext
│   │   └── types/               # TypeScript domain contracts
│   ├── app.json                 # Expo configuration (bundle ID, permissions)
│   ├── eas.json                 # Expo Application Services build profiles
│   └── package.json
├── web/                         # @dayflow/web: Next.js 14 Web Application
│   ├── src/
│   │   ├── app/                 # App router pages & REST API endpoints
│   │   │   ├── api/health/      # Zero-credential health check endpoint
│   │   │   ├── api/v1/          # RESTful v1 endpoints (tasks, habits, focus, notes, etc.)
│   │   │   ├── (dashboard)/     # Authenticated dashboard views
│   │   │   └── (auth)/          # Clerk sign-in / sign-up views
│   │   ├── components/          # React components & UI primitives
│   │   ├── server/              # Server-side business logic, DB connection, rate limiting
│   │   │   ├── db/              # MongoDB connection pooling & Mongoose models
│   │   │   └── utils/           # Rate limiting, formula injection sanitizer
│   │   └── types/               # Shared domain contracts
│   ├── tests/                   # 120+ Node.js unit and integration test suites
│   └── package.json
├── docs/                        # Comprehensive technical documentation suite
├── package.json                 # Monorepo root scripts & workspace configuration
└── README.md                    # Quickstart & architectural documentation
```

---

## 3. Data Flow & Security Boundary

1. **Request Ingestion**:
   - Clients send requests over TLS 1.3.
   - Mobile requests pass through an Android/iOS loopback or production API URL with `Authorization: Bearer <clerk_token>`.
   - Web requests pass through Clerk session cookies or Bearer headers.

2. **Rate Limiting & Threat Prevention**:
   - Every API invocation checks the sliding window rate limiter (`/server/utils/rate-limit.ts`) keyed by `${userId}:${action}` or `${clientIp}:${action}`.
   - Sensitive operations (CSV exports, task batch creation) enforce tight ceilings (e.g. 5 requests/minute).

3. **Authentication & Tenant Guard**:
   - All `/api/v1/*` routes query `auth()` from `@clerk/nextjs`.
   - Missing or expired tokens immediately trigger `401 Unauthorized`.
   - Every database query unconditionally applies `{ userId }` filtering. Request payloads are forbidden from overriding `userId`.

4. **Persistence & Auditing**:
   - Mongoose schemas enforce types, enums, length boundaries, and compound indexes.
   - Mongoose connections are cached across warm serverless invocations via global connection pooling (`global.mongoose`).

---

## 4. Multi-Platform Consistency Strategy

| Aspect | Web Implementation | Mobile Implementation |
|---|---|---|
| **Framework** | Next.js 14 App Router | Expo SDK 52 / React Native 0.76 |
| **Auth** | `@clerk/nextjs` | `@clerk/clerk-expo` + `expo-secure-store` |
| **Data Fetching** | `@tanstack/react-query` v5 | `@tanstack/react-query` v5 |
| **Styling** | Tailwind CSS + Lucide Icons | StyleSheet + Feather Vector Icons |
| **State Storage** | `localStorage` / Cookies | `expo-secure-store` / AsyncStorage |
| **Notifications** | Web Notifications API | `expo-notifications` (Channels) |
| **Offline Resilience** | Browser memory cache | TanStack Query cache + Background Reconcile |
