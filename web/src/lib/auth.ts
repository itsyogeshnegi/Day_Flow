import { auth, verifyToken } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./session";

export interface AuthContext {
  userId: string;
  email?: string;
  name?: string;
  role?: "admin" | "user";
  timezone?: string;
}

const DEMO_USER_ID = "user_dayflow_demo_default";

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

/**
 * Validates authenticated user session from:
 * 1. Signed HttpOnly `dayflow_session` cookie
 * 2. Clerk session or cryptographically verified Clerk Bearer JWT
 * 3. Explicit test/demo mode ONLY when ALLOW_DEMO_AUTH=true
 */
export async function getAuthenticatedUser(req?: NextRequest): Promise<AuthContext | null> {
  // 1. Check signed HttpOnly session cookie
  try {
    const cookieToken = req
      ? req.cookies.get(SESSION_COOKIE_NAME)?.value
      : (await cookies()).get(SESSION_COOKIE_NAME)?.value;

    if (cookieToken) {
      const session = verifySessionToken(cookieToken);
      if (session) {
        return {
          userId: session.userId,
          email: session.email,
          role: session.role,
        };
      }
    }
  } catch {
    // cookies() may throw outside request scope
  }

  // 2. Try Clerk cookie session
  if (isClerkConfigured()) {
    try {
      const { userId } = await auth();
      if (userId) {
        return { userId };
      }
    } catch {
      // ignore outside request context
    }
  }

  // 3. Try signed DayFlow session token or Clerk Bearer JWT (for mobile / API clients)
  if (req) {
    const authHeader = req.headers.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      if (token && token !== "null" && token !== "undefined") {
        // First check signed DayFlow session token (issued by /api/auth/mobile/login)
        const session = verifySessionToken(token);
        if (session) {
          return {
            userId: session.userId,
            email: session.email,
            role: session.role,
          };
        }

        // Fall back to cryptographically verified Clerk Bearer JWT if configured
        if (isClerkConfigured()) {
          try {
            const payload = await verifyToken(token, {
              secretKey: process.env.CLERK_SECRET_KEY,
            });
            if (payload?.sub) {
              return { userId: payload.sub };
            }
          } catch {
            return null;
          }
        }
      }
    }

    if (process.env.ALLOW_DEMO_AUTH === "true") {
      const explicitUserId = req.headers.get("x-user-id");
      if (explicitUserId && /^[a-zA-Z0-9_-]{3,128}$/.test(explicitUserId)) {
        return { userId: explicitUserId };
      }
    }
  }

  // 4. Demo fallback ONLY when explicitly enabled
  if (process.env.ALLOW_DEMO_AUTH === "true") {
    return {
      userId: DEMO_USER_ID,
      email: "demo@dayflow.dev",
      name: "DayFlow User",
      role: "user",
    };
  }

  return null;
}
