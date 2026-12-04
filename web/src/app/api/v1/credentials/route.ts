import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { CredentialRepository } from "@/server/repositories/credential.repository";
import {
  createCredentialSchema,
  credentialQuerySchema,
} from "@/server/validators/credential.validator";
import { successResponse, errorResponse } from "@/server/utils/api-response";
import { checkRateLimit } from "@/server/utils/rate-limit";
import { getVaultUnlockState } from "@/lib/vault-pin";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse("Unauthorized", 401);

    const vault = await getVaultUnlockState(user.userId);
    if (vault.hasPin && !vault.unlocked) {
      return errorResponse("Vault is locked. Enter your Vault PIN first.", 423);
    }

    const { searchParams } = new URL(req.url);
    const parsed = credentialQuerySchema.safeParse({
      category: searchParams.get("category") || "all",
      search: searchParams.get("search") || undefined,
    });

    if (!parsed.success) {
      return errorResponse(
        "Invalid query parameters",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const credentials = await CredentialRepository.findCredentials(
      user.userId,
      parsed.data
    );
    return successResponse(credentials);
  } catch (error: any) {
    console.error("GET /api/v1/credentials error:", error);
    return errorResponse(error.message || "Failed to fetch credentials", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse("Unauthorized", 401);

    const vault = await getVaultUnlockState(user.userId);
    if (vault.hasPin && !vault.unlocked) {
      return errorResponse("Vault is locked. Enter your Vault PIN first.", 423);
    }

    const rl = checkRateLimit(`${user.userId}:credentials_write`, 30, 60 * 1000);
    if (!rl.success) {
      return errorResponse("Too many requests. Please try again shortly.", 429);
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("Request body is required", 400);
    }

    delete (body as any).userId;
    delete (body as any)._id;

    const parsed = createCredentialSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((e) => e.message).join(", "),
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const credential = await CredentialRepository.createCredential(
      user.userId,
      parsed.data
    );
    return successResponse(credential, undefined, 201);
  } catch (error: any) {
    console.error("POST /api/v1/credentials error:", error);
    return errorResponse(error.message || "Failed to save credential", 500);
  }
}
