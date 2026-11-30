import { getAuthenticatedUser, AuthContext } from "@/lib/auth";

export async function requireAuthUser(): Promise<AuthContext> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  return user;
}

export function serialize<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}
