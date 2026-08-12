import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import prisma from "@/lib/db/client";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== "ADMIN") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  
  const { searchParams } = new URL(req.url);
  const testId = searchParams.get("testId");
  const subjectId = searchParams.get("subjectId");

  let questions;
  if (testId) {
    const tqs = await prisma.testQuestion.findMany({ where: { testId }, include: { question: { include: { options: { orderBy: { order: "asc" } }, natAnswer: true } } }, orderBy: { order: "asc" } });
    questions = tqs.map(tq => tq.question);
  } else {
    const where: any = { isActive: true };
    if (subjectId) where.subjectId = subjectId;
    questions = await prisma.question.findMany({ where, include: { options: { orderBy: { order: "asc" } }, natAnswer: true } });
  }

  const exported = questions.map(q => ({
    id: q.externalId ?? q.id,
    type: q.type,
    question: q.content,
    options: q.options.map(o => o.content),
    answer: q.type === "MCQ" ? q.options.findIndex(o => o.isCorrect) : q.type === "MSQ" ? q.options.reduce((acc, o, i) => o.isCorrect ? [...acc, i] : acc, [] as number[]) : undefined,
    natAnswer: q.natAnswer ? { exact: q.natAnswer.exactValue, min: q.natAnswer.minValue, max: q.natAnswer.maxValue } : undefined,
    marks: q.marks,
    negativeMarks: q.negativeMarks,
    explanation: q.explanation,
    difficulty: q.difficulty,
    tags: q.tags,
  }));

  return NextResponse.json(exported, { headers: { "Content-Disposition": "attachment; filename=questions.json" } });
}
