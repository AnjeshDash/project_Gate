import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { toggleBookmark, getBookmarkedQuestions } from "@/lib/db/questions";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { questionId } = await req.json();
  const result = await toggleBookmark((session.user as any).id, questionId);
  return NextResponse.json(result);
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const bookmarks = await getBookmarkedQuestions((session.user as any).id);
  return NextResponse.json(bookmarks);
}
