import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { NotesService } from "@/server/services/notes.service";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const exportData = await NotesService.exportNote(user.userId, id);

    return new NextResponse(exportData.content, {
      status: 200,
      headers: {
        "Content-Type": exportData.mimeType,
        "Content-Disposition": `attachment; filename="${exportData.filename}"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to export note" },
      { status: error.statusCode || 500 }
    );
  }
}
