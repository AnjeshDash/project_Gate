import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { submitAttempt, getAttemptResult } from "@/lib/db/attempts";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { answers, timeSpent } = await req.json();
  await submitAttempt(id, answers, timeSpent);
  const result = await getAttemptResult(id);
  return NextResponse.json(result);
}
