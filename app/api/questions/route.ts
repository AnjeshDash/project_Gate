import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { getQuestions, createQuestion } from "@/lib/db/questions";
import { QuestionSchema } from "@/lib/validation/schemas";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const filter = {
    search: searchParams.get("search") ?? undefined,
    subjectId: searchParams.get("subjectId") ?? undefined,
    topicId: searchParams.get("topicId") ?? undefined,
    difficulty: (searchParams.get("difficulty") as any) ?? undefined,
    type: (searchParams.get("type") as any) ?? undefined,
    page: parseInt(searchParams.get("page") ?? "1"),
    pageSize: parseInt(searchParams.get("pageSize") ?? "20"),
    isActive: true,
  };
  const result = await getQuestions(filter);
  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== "ADMIN") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    const data = QuestionSchema.parse(body);
    const question = await createQuestion(data);
    return NextResponse.json(question, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Validation error", details: error.errors }, { status: 400 });
  }
}
