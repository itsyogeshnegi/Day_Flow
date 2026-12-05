"use server";

import {
  CacheDomain,
  getDomainVersion,
  getDomainVersions,
  isRedisConfigured,
} from "@/server/cache/redis";
import { requireAuthUser } from "./_action-utils";

/**
 * Lightweight Server Action used by client views to check whether data for one or more
 * domains has changed in Redis without re-fetching MongoDB collections.
 */
export async function checkCacheVersionsAction(
  domains: CacheDomain[]
): Promise<{
  versions: Partial<Record<CacheDomain, string>>;
  backend: "redis" | "memory";
}> {
  const user = await requireAuthUser();
  const versions = await getDomainVersions(user.userId, domains);
  return {
    versions,
    backend: isRedisConfigured() ? "redis" : "memory",
  };
}

export async function checkCacheVersionAction(domain: CacheDomain): Promise<{
  domain: CacheDomain;
  version: string;
  backend: "redis" | "memory";
}> {
  const user = await requireAuthUser();
  const version = await getDomainVersion(user.userId, domain);
  return {
    domain,
    version,
    backend: isRedisConfigured() ? "redis" : "memory",
  };
}
