import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { CredentialRepository } from "@/server/repositories/credential.repository";
import { updateCredentialSchema } from "@/server/validators/credential.validator";
import { successResponse, errorResponse } from "@/server/utils/api-response";
import { checkRateLimit } from "@/server/utils/rate-limit";
import { getVaultUnlockState } from "@/lib/vault-pin";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse("Unauthorized", 401);

    const vault = await getVaultUnlockState(user.userId);
    if (vault.hasPin && !vault.unlocked) {
      return errorResponse("Vault is locked. Enter your Vault PIN first.", 423);
    }

    const { searchParams } = new URL(req.url);
    const includeSecret = searchParams.get("reveal") === "1";
    if (includeSecret) {
      const rl = checkRateLimit(`${user.userId}:credentials_reveal`, 60, 60 * 1000);
      if (!rl.success) {
        return errorResponse("Too many reveal requests. Please wait a moment.", 429);
      }
    }

    const cred = await CredentialRepository.findById(user.userId, id, {
      includeSecret,
    });
    if (!cred) return errorResponse("Credential not found", 404);
    return successResponse(cred);
  } catch (error: any) {
    console.error("GET /api/v1/credentials/[id] error:", error);
    return errorResponse(error.message || "Failed to fetch credential", 500);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse("Unauthorized", 401);

    const vault = await getVaultUnlockState(user.userId);
    if (vault.hasPin && !vault.unlocked) {
      return errorResponse("Vault is locked. Enter your Vault PIN first.", 423);
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("Request body is required", 400);
    }

    delete (body as any).userId;
    delete (body as any)._id;

    const parsed = updateCredentialSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((e) => e.message).join(", "),
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const updated = await CredentialRepository.updateCredential(
      user.userId,
      id,
      parsed.data
    );
    if (!updated) return errorResponse("Credential not found", 404);
    return successResponse(updated);
  } catch (error: any) {
    console.error("PATCH /api/v1/credentials/[id] error:", error);
    return errorResponse(error.message || "Failed to update credential", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse("Unauthorized", 401);

    const vault = await getVaultUnlockState(user.userId);
    if (vault.hasPin && !vault.unlocked) {
      return errorResponse("Vault is locked. Enter your Vault PIN first.", 423);
    }

    const deleted = await CredentialRepository.deleteCredential(user.userId, id);
    if (!deleted) return errorResponse("Credential not found", 404);
    return successResponse({ deleted: true });
  } catch (error: any) {
    console.error("DELETE /api/v1/credentials/[id] error:", error);
    return errorResponse(error.message || "Failed to delete credential", 500);
  }
}
