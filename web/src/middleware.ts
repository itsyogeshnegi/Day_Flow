import { NextResponse } from "next/server";
import type { NextFetchEvent, NextRequest } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const SESSION_COOKIE_NAME = "dayflow_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24; // Strict 24-hour absolute session

const isPublicRoute = createRouteMatcher([
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/auth(.*)",
  "/api/health",
  "/api/v1/push/dispatch",
  "/149e9513-01fa-4fb0-aad4-566afd725d1b(.*)",
  "/robots.txt",
]);

function isClerkConfigured(): boolean {
  const pubKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || "";
  const secretKey = process.env.CLERK_SECRET_KEY || "";
  return (
    Boolean(pubKey) &&
    Boolean(secretKey) &&
    !pubKey.includes("sample_key") &&
    !secretKey.includes("sample_key")
  );
}

function getEdgeSessionSecret(): string {
  return (
    process.env.AUTH_SESSION_SECRET ||
    process.env.CLERK_SECRET_KEY ||
    (process.env.NODE_ENV !== "production" ? "dayflow-dev-session-secret-change-in-prod" : "")
  );
}

function base64UrlToUint8Array(b64Url: string): Uint8Array {
  const padded = b64Url.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (b64Url.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function verifySessionTokenEdge(token: string | undefined): Promise<boolean> {
  if (!token || !token.includes(".")) return false;
  const [encodedPayload, sigB64] = token.split(".");
  if (!encodedPayload || !sigB64) return false;

  const secret = getEdgeSessionSecret();
  if (!secret) return false;

  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const sigBytes = base64UrlToUint8Array(sigB64);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      encoder.encode(encodedPayload)
    );
    if (!valid) return false;

    const payloadJson = new TextDecoder().decode(base64UrlToUint8Array(encodedPayload));
    const payload = JSON.parse(payloadJson) as { userId?: string; iat?: number; exp?: number };
    const now = Math.floor(Date.now() / 1000);
    if (!payload.userId || !payload.exp || !payload.iat) return false;
    if (payload.exp <= now || now - payload.iat >= SESSION_MAX_AGE_SECONDS) return false;
    return true;
  } catch {
    return false;
  }
}

const clerkProtectedMiddleware = clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    await auth.protect();
  }
});

export default async function middleware(req: NextRequest, event: NextFetchEvent) {
  const { pathname } = req.nextUrl;

  // Hide internal /api/v1/* endpoints from external/browser access,
  // except dedicated browser/device endpoints (Web Push, Food Photo AI Scan)
  // and Bearer-authenticated mobile requests (each route enforces getAuthenticatedUser).
  const hasBearerAuth = (req.headers.get("authorization") || "").startsWith("Bearer ");
  const isAllowedV1Endpoint =
    pathname.startsWith("/api/v1/push/") ||
    pathname === "/api/v1/fitness/analyze-food" ||
    hasBearerAuth;

  if (pathname.startsWith("/api/v1") && !isAllowedV1Endpoint) {
    return NextResponse.json(
      { success: false, error: "Not Found" },
      { status: 404 }
    );
  }

  // Allow Bearer-authenticated mobile requests whose signed 24h DayFlow token
  // is cryptographically valid at the Edge (each route also verifies via getAuthenticatedUser).
  if (pathname.startsWith("/api/v1") && hasBearerAuth) {
    const bearerToken = (req.headers.get("authorization") || "").slice(7).trim();
    if (await verifySessionTokenEdge(bearerToken)) {
      return NextResponse.next();
    }
  }

  if (isClerkConfigured()) {
    return clerkProtectedMiddleware(req, event);
  }

  const sessionCookie = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const isAuthenticated = await verifySessionTokenEdge(sessionCookie);

  // Redirect already-signed-in users away from auth pages
  if (isAuthenticated && (pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up"))) {
    return NextResponse.redirect(new URL("/today", req.url));
  }

  if (isPublicRoute(req)) {
    return NextResponse.next();
  }

  if (!isAuthenticated) {
    if (pathname.startsWith("/api/")) {
      const res = NextResponse.json(
        { success: false, error: sessionCookie ? "Session expired" : "Unauthorized" },
        { status: 401 }
      );
      if (sessionCookie) res.cookies.delete(SESSION_COOKIE_NAME);
      return res;
    }
    const signInUrl = new URL("/sign-in", req.url);
    if (sessionCookie) {
      signInUrl.searchParams.set("expired", "1");
    }
    if (pathname !== "/" && pathname.startsWith("/")) {
      signInUrl.searchParams.set("redirect_url", pathname);
    }
    const res = NextResponse.redirect(signInUrl);
    if (sessionCookie) {
      res.cookies.delete(SESSION_COOKIE_NAME);
    }
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
