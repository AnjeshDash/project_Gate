import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { saveAnswer } from "@/lib/db/attempts";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { attemptId, questionId, ...data } = await req.json();
  await saveAnswer(attemptId, questionId, data);
  return NextResponse.json({ success: true });
}
