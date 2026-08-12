import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { addQuestionToTest, removeQuestionFromTest, reorderTestQuestions, updateTestTotalMarks } from "@/lib/db/tests";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: testId } = await params;
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== "ADMIN") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { questionId, order } = await req.json();
  const tq = await addQuestionToTest(testId, questionId, order);
  await updateTestTotalMarks(testId);
  return NextResponse.json(tq, { status: 201 });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: testId } = await params;
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== "ADMIN") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { questionId } = await req.json();
  await removeQuestionFromTest(testId, questionId);
  await updateTestTotalMarks(testId);
  return NextResponse.json({ success: true });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: testId } = await params;
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== "ADMIN") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { questionIds } = await req.json();
  await reorderTestQuestions(testId, questionIds);
  return NextResponse.json({ success: true });
}
