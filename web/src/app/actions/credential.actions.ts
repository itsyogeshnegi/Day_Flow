"use server";

import { CredentialRepository } from "@/server/repositories/credential.repository";
import {
  createCredentialSchema,
  updateCredentialSchema,
  credentialQuerySchema,
} from "@/server/validators/credential.validator";
import { checkRateLimit } from "@/server/utils/rate-limit";
import { requireVaultUnlockedIfPinSet } from "@/lib/vault-pin";
import { requireAuthUser, serialize } from "./_action-utils";
import { bumpDomainVersion, stableCacheKey, withVersionedCache } from "@/server/cache/redis";

export async function getCredentialsAction(params?: {
  category?: string;
  search?: string;
}) {
  const user = await requireAuthUser();
  await requireVaultUnlockedIfPinSet(user.userId);
  const parsed = credentialQuerySchema.safeParse({
    category: params?.category || "all",
    search: params?.search || undefined,
  });
  if (!parsed.success) {
    throw new Error("Invalid credential query parameters");
  }
  const key = stableCacheKey("credentials:list", parsed.data as Record<string, unknown>);
  return withVersionedCache(user.userId, "credentials", key, async () => {
    const credentials = await CredentialRepository.findCredentials(user.userId, parsed.data);
    return serialize(credentials);
  });
}

export async function revealCredentialAction(id: string) {
  const user = await requireAuthUser();
  await requireVaultUnlockedIfPinSet(user.userId);
  const rl = checkRateLimit(`${user.userId}:credentials_reveal`, 60, 60 * 1000);
  if (!rl.success) {
    throw new Error("Too many reveal requests. Please wait a moment.");
  }
  const cred = await CredentialRepository.findById(user.userId, id, {
    includeSecret: true,
  });
  if (!cred) throw new Error("Credential not found");
  return serialize(cred);
}

export async function createCredentialAction(payload: Record<string, any>) {
  const user = await requireAuthUser();
  await requireVaultUnlockedIfPinSet(user.userId);
  const rl = checkRateLimit(`${user.userId}:credentials_write`, 30, 60 * 1000);
  if (!rl.success) {
    throw new Error("Too many requests. Please try again shortly.");
  }
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;
  const parsed = createCredentialSchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const created = await CredentialRepository.createCredential(user.userId, parsed.data);
  await bumpDomainVersion(user.userId, "credentials");
  return serialize(created);
}

export async function updateCredentialAction(id: string, payload: Record<string, any>) {
  const user = await requireAuthUser();
  await requireVaultUnlockedIfPinSet(user.userId);
  const rl = checkRateLimit(`${user.userId}:credentials_write`, 30, 60 * 1000);
  if (!rl.success) {
    throw new Error("Too many requests. Please try again shortly.");
  }
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;
  const parsed = updateCredentialSchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const updated = await CredentialRepository.updateCredential(user.userId, id, parsed.data);
  if (!updated) throw new Error("Credential not found");
  await bumpDomainVersion(user.userId, "credentials");
  return serialize(updated);
}

export async function deleteCredentialAction(id: string) {
  const user = await requireAuthUser();
  await requireVaultUnlockedIfPinSet(user.userId);
  const deleted = await CredentialRepository.deleteCredential(user.userId, id);
  if (!deleted) throw new Error("Credential not found");
  await bumpDomainVersion(user.userId, "credentials");
  return { deleted: true };
}
