import { NextRequest } from "next/server";
import { getAuthenticatedUser, AuthContext } from "./auth";
import { connectToDatabase } from "@/server/db/mongodb";
import { UserModel } from "@/server/models/User";
import { memoryDb } from "@/server/repositories/memoryStore";

export const PRIMARY_ADMIN_EMAIL = "yyogesh.singh.negi@gmail.com";

export type AdminCheckResult =
  | { ok: true; user: AuthContext }
  | { ok: false; status: 401 | 403; error: string };

/**
 * Strictly verifies on the server that the caller is authenticated AND
 * holds admin privileges in the database for the authorized admin email.
 */
export async function requireAdmin(req?: NextRequest): Promise<AdminCheckResult> {
  const authUser = await getAuthenticatedUser(req);
  if (!authUser) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }

  const db = await connectToDatabase();
  if (db) {
    const dbUser = await UserModel.findOne({ userId: authUser.userId })
      .select("userId email role")
      .lean();

    if (
      !dbUser ||
      dbUser.role !== "admin" ||
      dbUser.email.toLowerCase() !== PRIMARY_ADMIN_EMAIL
    ) {
      return { ok: false, status: 403, error: "Forbidden: Admin access required" };
    }
    return {
      ok: true,
      user: { ...authUser, email: dbUser.email, role: "admin" },
    };
  }

  const memUser = memoryDb.users.find((u) => u.userId === authUser.userId);
  if (
    !memUser ||
    memUser.role !== "admin" ||
    memUser.email.toLowerCase() !== PRIMARY_ADMIN_EMAIL
  ) {
    return { ok: false, status: 403, error: "Forbidden: Admin access required" };
  }

  return {
    ok: true,
    user: { ...authUser, email: memUser.email, role: "admin" },
  };
}
