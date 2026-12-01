import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PRIMARY_ADMIN_EMAIL, requireAdmin } from "@/lib/admin";
import { connectToDatabase } from "@/server/db/mongodb";
import { UserModel } from "@/server/models/User";
import { memoryDb } from "@/server/repositories/memoryStore";
import { hashPassword } from "@/lib/session";
import { encryptSensitive } from "@/server/utils/crypto";

export const dynamic = "force-dynamic";

const resetPasswordSchema = z.object({
  password: z.string().min(6, "Password must be at least 6 characters").max(200),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const adminCheck = await requireAdmin(req);
    if (!adminCheck.ok) {
      return NextResponse.json(
        { success: false, error: adminCheck.error },
        { status: adminCheck.status, headers: { "Cache-Control": "no-store" } }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const adminProvisionedPasswordEnc = encryptSensitive(parsed.data.password);

    const db = await connectToDatabase();
    if (db) {
      const updated = await UserModel.findOneAndUpdate(
        { userId: id },
        { $set: { passwordHash, adminProvisionedPasswordEnc } },
        { new: true }
      )
        .select("userId name email role")
        .lean();

      if (!updated) {
        return NextResponse.json(
          { success: false, error: "User not found" },
          { status: 404, headers: { "Cache-Control": "no-store" } }
        );
      }

      return NextResponse.json(
        {
          success: true,
          data: {
            userId: updated.userId,
            provisionedPassword: parsed.data.password,
          },
        },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const memUser: any = memoryDb.users.find((u) => u.userId === id);
    if (!memUser) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }
    memUser.passwordHash = passwordHash;
    memUser.adminProvisionedPasswordEnc = adminProvisionedPasswordEnc;

    return NextResponse.json(
      { success: true, data: { userId: memUser.userId, provisionedPassword: parsed.data.password } },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("PATCH /api/v1/admin/users/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update password" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const adminCheck = await requireAdmin(req);
    if (!adminCheck.ok) {
      return NextResponse.json(
        { success: false, error: adminCheck.error },
        { status: adminCheck.status, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (id === adminCheck.user.userId) {
      return NextResponse.json(
        { success: false, error: "Cannot delete your own primary admin account" },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const db = await connectToDatabase();
    if (db) {
      const target = await UserModel.findOne({ userId: id }).select("email").lean();
      if (!target) {
        return NextResponse.json(
          { success: false, error: "User not found" },
          { status: 404, headers: { "Cache-Control": "no-store" } }
        );
      }
      if (target.email.toLowerCase() === PRIMARY_ADMIN_EMAIL) {
        return NextResponse.json(
          { success: false, error: "Cannot delete primary admin account" },
          { status: 400, headers: { "Cache-Control": "no-store" } }
        );
      }
      await UserModel.deleteOne({ userId: id }).exec();
      return NextResponse.json(
        { success: true },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    memoryDb.users = memoryDb.users.filter((u) => u.userId !== id);
    return NextResponse.json(
      { success: true },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("DELETE /api/v1/admin/users/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete user" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
