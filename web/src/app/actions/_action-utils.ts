import { getAuthenticatedUser, AuthContext } from "@/lib/auth";
import { verifyBotId } from "@/lib/botid";

export async function requireAuthUser(): Promise<AuthContext> {
  const verification = await verifyBotId();
  if (verification.isBot) {
    throw new Error("Access denied");
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  return user;
}

export function serialize<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}
