import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { createAttempt, getUserAttempts } from "@/lib/db/attempts";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { testId, mode } = await req.json();
  const attempt = await createAttempt((session.user as any).id, testId, mode ?? "EXAM");
  return NextResponse.json(attempt, { status: 201 });
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const attempts = await getUserAttempts((session.user as any).id);
  return NextResponse.json(attempts);
}
