import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { NotesService } from "@/server/services/notes.service";
import { createNoteSchema, noteQuerySchema } from "@/server/validators/note.validator";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const queryParams: any = {};
    if (searchParams.get("category")) queryParams.category = searchParams.get("category");
    if (searchParams.get("search")) queryParams.search = searchParams.get("search");
    if (searchParams.get("tag")) queryParams.tag = searchParams.get("tag");
    if (searchParams.get("noteType")) queryParams.noteType = searchParams.get("noteType");
    if (searchParams.get("isPinned")) queryParams.isPinned = searchParams.get("isPinned");
    if (searchParams.get("isBookmarked")) queryParams.isBookmarked = searchParams.get("isBookmarked");
    if (searchParams.get("isArchived")) queryParams.isArchived = searchParams.get("isArchived");
    if (searchParams.get("reviewStatus")) queryParams.reviewStatus = searchParams.get("reviewStatus");
    if (searchParams.get("sortBy")) queryParams.sortBy = searchParams.get("sortBy");
    if (searchParams.get("sortOrder")) queryParams.sortOrder = searchParams.get("sortOrder");
    if (searchParams.get("limit")) queryParams.limit = searchParams.get("limit");
    if (searchParams.get("page")) queryParams.page = searchParams.get("page");

    const parsed = noteQuerySchema.safeParse(queryParams);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((e) => e.message).join(", ") },
        { status: 400 }
      );
    }

    const result = await NotesService.listNotes(user.userId, parsed.data);
    return NextResponse.json({
      success: true,
      data: result.notes,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch notes" },
      { status: error.statusCode || 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = createNoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((e) => e.message).join(", ") },
        { status: 400 }
      );
    }

    const note = await NotesService.createNote(user.userId, parsed.data);
    return NextResponse.json({ success: true, data: note }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create note" },
      { status: error.statusCode || 500 }
    );
  }
}
