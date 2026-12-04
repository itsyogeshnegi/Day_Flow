"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { hashPassword, verifyPassword } from "@/lib/session";
import { checkRateLimit } from "@/server/utils/rate-limit";
import {
  getUserVaultPinHash,
  getVaultUnlockState,
  setUserVaultPinHash,
  signVaultUnlockToken,
  VAULT_COOKIE_NAME,
  VAULT_UNLOCK_SECONDS,
} from "@/lib/vault-pin";
import { requireAuthUser } from "./_action-utils";

const pinSchema = z
  .string()
  .trim()
  .regex(/^\d{4,6}$/, "Vault PIN must be 4 to 6 numeric digits");

async function setVaultUnlockCookie(userId: string) {
  const token = signVaultUnlockToken(userId);
  const cookieStore = await cookies();
  cookieStore.set(VAULT_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: VAULT_UNLOCK_SECONDS,
  });
}

async function clearVaultUnlockCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(VAULT_COOKIE_NAME);
}

export async function getVaultPinStatusAction() {
  const user = await requireAuthUser();
  return getVaultUnlockState(user.userId);
}

export async function setVaultPinAction(pin: string, currentPin?: string) {
  const user = await requireAuthUser();
  const rl = checkRateLimit(`${user.userId}:vault_pin_set`, 10, 10 * 60 * 1000);
  if (!rl.success) {
    throw new Error("Too many PIN update attempts. Please wait a few minutes.");
  }

  const parsed = pinSchema.safeParse(pin);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Invalid PIN format");
  }

  const existingHash = await getUserVaultPinHash(user.userId);
  if (existingHash) {
    if (!currentPin) {
      throw new Error("Current PIN is required to change your Vault PIN.");
    }
    const ok = await verifyPassword(currentPin.trim(), existingHash);
    if (!ok) {
      throw new Error("Current PIN is incorrect.");
    }
  }

  const nextHash = await hashPassword(parsed.data);
  await setUserVaultPinHash(user.userId, nextHash);
  await setVaultUnlockCookie(user.userId);

  return {
    hasPin: true,
    unlocked: true,
    remainingSeconds: VAULT_UNLOCK_SECONDS,
  };
}

export async function verifyVaultPinAction(pin: string) {
  const user = await requireAuthUser();
  const rl = checkRateLimit(`${user.userId}:vault_pin_verify`, 5, 5 * 60 * 1000);
  if (!rl.success) {
    throw new Error("Too many incorrect PIN attempts. Locked for 5 minutes.");
  }

  const parsed = pinSchema.safeParse(pin);
  if (!parsed.success) {
    throw new Error("PIN must be 4 to 6 digits.");
  }

  const existingHash = await getUserVaultPinHash(user.userId);
  if (!existingHash) {
    return { hasPin: false, unlocked: true, remainingSeconds: 0 };
  }

  const ok = await verifyPassword(parsed.data, existingHash);
  if (!ok) {
    throw new Error("Incorrect Vault PIN.");
  }

  await setVaultUnlockCookie(user.userId);
  return {
    hasPin: true,
    unlocked: true,
    remainingSeconds: VAULT_UNLOCK_SECONDS,
  };
}

export async function lockVaultAction() {
  await requireAuthUser();
  await clearVaultUnlockCookie();
  return { locked: true };
}

export async function removeVaultPinAction(currentPin: string) {
  const user = await requireAuthUser();
  const existingHash = await getUserVaultPinHash(user.userId);
  if (!existingHash) {
    await clearVaultUnlockCookie();
    return { hasPin: false, unlocked: true, remainingSeconds: 0 };
  }

  const ok = await verifyPassword((currentPin || "").trim(), existingHash);
  if (!ok) {
    throw new Error("Current PIN is incorrect.");
  }

  await setUserVaultPinHash(user.userId, null);
  await clearVaultUnlockCookie();
  return { hasPin: false, unlocked: true, remainingSeconds: 0 };
}
