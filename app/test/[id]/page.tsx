import { requireAuth } from "@/lib/auth/session";
import { getTestById } from "@/lib/db/tests";
import { notFound, redirect } from "next/navigation";
import { TestClient } from "./TestClient";
import prisma from "@/lib/db/client";

export default async function TestPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ mode?: string }> }) {
  const session = await requireAuth();
  const { id } = await params;
  const { mode = "EXAM" } = await searchParams;
  const userId = (session.user as any).id;

  const test = await getTestById(id, true);
  if (!test || (!test.isPublished && (session.user as any).role !== "ADMIN")) notFound();

  // Create or resume attempt
  const existing = await prisma.attempt.findFirst({ where: { userId, testId: id, status: "IN_PROGRESS" } });
  let attempt = existing;
  if (!attempt) {
    attempt = await prisma.attempt.create({ data: { userId, testId: id, mode: mode as any, status: "IN_PROGRESS" } });
  }

  // Load saved answers
  const savedAnswers = await prisma.attemptAnswer.findMany({ where: { attemptId: attempt.id } });
  const answersMap: Record<string, any> = {};
  for (const a of savedAnswers) {
    answersMap[a.questionId] = {
      questionId: a.questionId,
      selectedOptionId: a.selectedOptionId ?? undefined,
      selectedOptions: a.selectedOptions,
      natValue: a.natValue ?? undefined,
      isMarkedReview: a.isMarkedReview,
      isVisited: a.isVisited,
      timeSpent: a.timeSpent,
    };
  }

  return <TestClient test={test as any} attemptId={attempt.id} mode={mode as any} initialAnswers={answersMap} />;
}
