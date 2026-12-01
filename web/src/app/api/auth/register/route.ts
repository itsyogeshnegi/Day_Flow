import { NextResponse } from "next/server";
import { verifyBotId } from "@/lib/botid";

export const dynamic = "force-dynamic";

export async function POST() {
  const verification = await verifyBotId();
  if (verification.isBot) {
    return NextResponse.json(
      { success: false, error: "Access denied" },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      success: false,
      error: "Public registration is disabled for this workspace.",
    },
    { status: 403, headers: { "Cache-Control": "no-store" } }
  );
}
