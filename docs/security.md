# DayFlow Security Architecture & Hardening Guide

## 1. Multi-Tenant Data Isolation Principle

Every entity in DayFlow is strictly scoped by `userId`.
- No database query is executed without an authenticated `userId` filter.
- Client payloads containing `userId` are automatically rejected or stripped by Zod schema validation; `userId` is exclusively injected from verified server-side session claims.
- Cross-tenant queries return `404 Not Found` or empty sets to prevent resource enumeration.

---

## 2. Authentication & Session Verification

- **Identity Provider**: Clerk Authentication.
- **Web Runtime**: Clerk middleware parses HTTP cookies and validates cryptographically signed session JWTs.
- **Mobile Runtime**: Expo native client secures Clerk session tokens in hardware-backed storage (`expo-secure-store`) and attaches them via standard `Authorization: Bearer <token>` headers.
- **Token Cache**: Re-uses authenticated sessions on native cold starts without presenting login screens.

---

## 3. Sliding Window Rate Limiting

To prevent brute force, DoS, and abusive resource consumption, all public and resource-heavy endpoints pass through an in-memory sliding window rate limiter (`/server/utils/rate-limit.ts`):

| Endpoint | Window | Limit | Response on Exceed |
|---|---|---|---|
| `/api/v1/analytics/export` | 60 sec | 5 req | 429 Too Many Requests (`Retry-After: N`) |
| `/api/v1/tasks` (POST) | 60 sec | 30 req | 429 Too Many Requests |
| `/api/v1/notes` (POST) | 60 sec | 30 req | 429 Too Many Requests |
| General `/api/v1/*` | 60 sec | 120 req | 429 Too Many Requests |

---

## 4. Input Sanitization & Attack Mitigation

### 4.1. CSV / Formula Injection (CSV Injection)
When exporting productivity analytics or task lists to CSV, malicious payloads beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` can execute arbitrary commands in Microsoft Excel and Google Sheets.
DayFlow sanitizes all string cells via `sanitizeCsvCell()` by prepending a single quote (`'`) to neutralize formulas, compliant with RFC 4180.

### 4.2. Stored Cross-Site Scripting (XSS)
User-generated Markdown notes and interview questions are sanitized prior to rendering using custom Markdown parsers that neutralize raw `<script>`, `<iframe>`, `javascript:` URIs, and event handlers (`onload`, `onerror`).

### 4.3. NoSQL Injection Prevention
Mongoose models enforce strict schema validation. Field queries with operator objects (`{ "$gt": "" }`) are stripped and typed using Zod parsing before query execution.

---

## 5. HTTP Security Headers

The Next.js production server enforces the following hardened headers:

```
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://clerk.com; style-src 'self' 'unsafe-inline';
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Cache-Control: no-store, no-cache, must-revalidate (on all authenticated API responses)
```
