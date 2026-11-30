import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      error: "Public registration is disabled for this workspace.",
    },
    { status: 403, headers: { "Cache-Control": "no-store" } }
  );
}
