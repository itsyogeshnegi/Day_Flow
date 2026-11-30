# DayFlow Production Release Readiness Checklist

Use this pre-flight verification checklist prior to tagging and publishing any production release of DayFlow.

---

## 1. Code Quality & Automated Test Gates

- [ ] `npm run typecheck:web` passes with 0 TypeScript compiler errors.
- [ ] `npm run lint:web` passes with 0 ESLint warnings or errors.
- [ ] `npm run typecheck:app` passes with 0 TypeScript compiler errors.
- [ ] `npm run lint:app` passes with 0 ESLint warnings or errors.
- [ ] `npm run test:web` passes all 120+ unit and integration test suites.
- [ ] `npm run build:web` successfully compiles production Next.js artifacts.

---

## 2. Security & Compliance Verification

- [ ] Zero hardcoded secrets, API keys, or private database URIs in source code.
- [ ] `/api/health` returns HTTP 200 OK without leaking environment strings or stack traces.
- [ ] Sliding window rate limiting verified on `/api/v1/analytics/export` and `/api/v1/tasks`.
- [ ] CSV formula injection protection verified with leading single-quote neutralization.
- [ ] Clerk production keys (`pk_live_...` and `sk_live_...`) configured in deployment environment.
- [ ] Multi-tenant isolation verified: all database queries strictly filter by authenticated `userId`.

---

## 3. Web Production Release Gates (Vercel)

- [ ] Environment variables configured in Vercel dashboard.
- [ ] Custom domain SSL certificates active and verified.
- [ ] Next.js production caching headers and security headers active.
- [ ] Smoke test sign-in, task creation, habit tracking, timer start, and note export.

---

## 4. Mobile Production Release Gates (Expo EAS)

- [ ] Android package name `com.dayflow.app` and iOS bundle identifier `com.dayflow.app` match store accounts.
- [ ] Version code (Android) and build number (iOS) incremented.
- [ ] App icons (`icon.png`, `adaptive-icon.png`, `splash.png`, `favicon.png`) rendered and verified.
- [ ] Production API URL configured in Expo environment secrets.
- [ ] EAS production build succeeded for Android AAB.
- [ ] EAS production build succeeded for iOS IPA.
- [ ] Internal test track verification completed on physical devices.
