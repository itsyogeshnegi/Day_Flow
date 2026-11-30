# Web Application Production Deployment Guide (Vercel)

## 1. Overview
The DayFlow Web application (`@dayflow/web`) is built with Next.js 14 and is optimized for zero-config deployment on Vercel or any Node.js container environment (Docker / AWS ECS / Google Cloud Run).

---

## 2. Environment Variables Configuration

Configure the following environment variables in the Vercel Project Settings:

| Variable Name | Required | Description | Example |
|---|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key for client-side auth | `pk_live_...` |
| `CLERK_SECRET_KEY` | Yes | Clerk secret key for server-side auth | `sk_live_...` |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Yes | Sign in route path | `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Yes | Sign up route path | `/sign-up` |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL` | Yes | Route after sign in | `/` |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL` | Yes | Route after sign up | `/` |
| `MONGODB_URI` | Yes | MongoDB Atlas production connection string | `mongodb+srv://user:pass@cluster.mongodb.net/dayflow?retryWrites=true&w=majority` |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical production web URL | `https://dayflow.dev` |

---

## 3. Vercel Monorepo Settings

1. **Root Directory**: `web`
2. **Build Command**: `next build` (or root `npm run build:web`)
3. **Output Directory**: `.next`
4. **Install Command**: `npm install`
5. **Node.js Version**: `20.x`

---

## 4. Production Build Verification

Verify that the application builds cleanly before deploying:

```bash
# In repository root
npm run typecheck:web
npm run lint:web
npm run test:web
npm run build:web
```

---

## 5. Domain & SSL Setup

1. Add your custom domain in Vercel (`dayflow.dev` and `www.dayflow.dev`).
2. Point your DNS A / CNAME records to Vercel's anycast edge network:
   - `A` record for `@` pointing to `76.76.21.21`
   - `CNAME` record for `www` pointing to `cname.vercel-dns.com`
3. Vercel automatically issues and renews Let's Encrypt TLS 1.3 certificates.
