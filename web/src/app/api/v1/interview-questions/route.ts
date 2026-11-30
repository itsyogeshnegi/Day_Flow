import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { InterviewQuestionService } from "@/server/services/interview-question.service";
import {
  createInterviewQuestionSchema,
  questionQuerySchema,
} from "@/server/validators/interview-question.validator";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const queryParams: any = {};
    if (searchParams.get("technology")) queryParams.technology = searchParams.get("technology");
    if (searchParams.get("topic")) queryParams.topic = searchParams.get("topic");
    if (searchParams.get("difficulty")) queryParams.difficulty = searchParams.get("difficulty");
    if (searchParams.get("search")) queryParams.search = searchParams.get("search");
    if (searchParams.get("tag")) queryParams.tag = searchParams.get("tag");
    if (searchParams.get("isBookmarked")) queryParams.isBookmarked = searchParams.get("isBookmarked");
    if (searchParams.get("isArchived")) queryParams.isArchived = searchParams.get("isArchived");
    if (searchParams.get("reviewStatus")) queryParams.reviewStatus = searchParams.get("reviewStatus");
    if (searchParams.get("sortBy")) queryParams.sortBy = searchParams.get("sortBy");
    if (searchParams.get("sortOrder")) queryParams.sortOrder = searchParams.get("sortOrder");
    if (searchParams.get("limit")) queryParams.limit = searchParams.get("limit");
    if (searchParams.get("page")) queryParams.page = searchParams.get("page");

    const parsed = questionQuerySchema.safeParse(queryParams);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((e) => e.message).join(", ") },
        { status: 400 }
      );
    }

    const result = await InterviewQuestionService.listQuestions(user.userId, parsed.data);
    return NextResponse.json({
      success: true,
      data: result.questions,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch questions" },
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
    const parsed = createInterviewQuestionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((e) => e.message).join(", ") },
        { status: 400 }
      );
    }

    const question = await InterviewQuestionService.createQuestion(user.userId, parsed.data);
    return NextResponse.json({ success: true, data: question }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create question" },
      { status: error.statusCode || 500 }
    );
  }
}
