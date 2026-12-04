import crypto from "crypto";
import { cookies } from "next/headers";
import { connectToDatabase } from "@/server/db/mongodb";
import { UserModel } from "@/server/models/User";
import { memoryDb } from "@/server/repositories/memoryStore";

export const VAULT_COOKIE_NAME = "dayflow_vault_unlock";
export const VAULT_UNLOCK_SECONDS = 300; // 5 minutes

function getVaultSecret(): string {
  const secret =
    process.env.AUTH_SESSION_SECRET ||
    process.env.CARD_ENCRYPTION_KEY ||
    process.env.CLERK_SECRET_KEY ||
    (process.env.NODE_ENV !== "production" ? "dayflow-dev-vault-pin-secret" : "");
  if (!secret) {
    throw new Error("AUTH_SESSION_SECRET must be configured in production");
  }
  return `vault:${secret}`;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(input: string): string {
  const padded =
    input.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded, "base64").toString("utf8");
}

export function signVaultUnlockToken(userId: string): string {
  const now = Math.floor(Date.now() / 1000);
  const payload = { userId, iat: now, exp: now + VAULT_UNLOCK_SECONDS };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto.createHmac("sha256", getVaultSecret()).update(encoded).digest();
  return `${encoded}.${base64UrlEncode(sig)}`;
}

export function verifyVaultUnlockToken(
  token: string,
  expectedUserId: string
): { valid: boolean; remainingSeconds: number } {
  if (!token || !token.includes(".")) return { valid: false, remainingSeconds: 0 };
  const [encoded, sigB64] = token.split(".");
  if (!encoded || !sigB64) return { valid: false, remainingSeconds: 0 };

  try {
    const expectedSig = base64UrlEncode(
      crypto.createHmac("sha256", getVaultSecret()).update(encoded).digest()
    );
    const a = Buffer.from(sigB64, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { valid: false, remainingSeconds: 0 };
    }
    const parsed = JSON.parse(base64UrlDecode(encoded)) as { userId: string; exp: number };
    const now = Math.floor(Date.now() / 1000);
    if (parsed.userId !== expectedUserId || parsed.exp <= now) {
      return { valid: false, remainingSeconds: 0 };
    }
    return { valid: true, remainingSeconds: parsed.exp - now };
  } catch {
    return { valid: false, remainingSeconds: 0 };
  }
}

export async function getUserVaultPinHash(userId: string): Promise<string | null> {
  const db = await connectToDatabase();
  if (db) {
    const doc = await UserModel.findOne({ userId }).select("+vaultPinHash").lean().exec();
    return doc?.vaultPinHash || null;
  }
  return memoryDb.vaultPinHashes[userId] || null;
}

export async function setUserVaultPinHash(
  userId: string,
  pinHash: string | null
): Promise<void> {
  const db = await connectToDatabase();
  if (db) {
    if (pinHash) {
      await UserModel.updateOne({ userId }, { $set: { vaultPinHash: pinHash } }).exec();
    } else {
      await UserModel.updateOne({ userId }, { $unset: { vaultPinHash: 1 } }).exec();
    }
    return;
  }
  if (pinHash) {
    memoryDb.vaultPinHashes[userId] = pinHash;
  } else {
    delete memoryDb.vaultPinHashes[userId];
  }
}

export async function getVaultUnlockState(userId: string): Promise<{
  hasPin: boolean;
  unlocked: boolean;
  remainingSeconds: number;
}> {
  const pinHash = await getUserVaultPinHash(userId);
  if (!pinHash) {
    return { hasPin: false, unlocked: true, remainingSeconds: 0 };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(VAULT_COOKIE_NAME)?.value || "";
  const verified = verifyVaultUnlockToken(token, userId);
  return {
    hasPin: true,
    unlocked: verified.valid,
    remainingSeconds: verified.remainingSeconds,
  };
}

export async function requireVaultUnlockedIfPinSet(userId: string): Promise<void> {
  const state = await getVaultUnlockState(userId);
  if (state.hasPin && !state.unlocked) {
    throw new Error("Vault is locked. Enter your Vault PIN to access secrets.");
  }
}
