import prisma from "./client";
import { calculateScore } from "@/lib/scoring/engine";
import type { AttemptAnswer } from "@/types";

export async function createAttempt(userId: string, testId: string, mode: "EXAM" | "PRACTICE" | "REVISION") {
  // Check for existing in-progress attempt
  const existing = await prisma.attempt.findFirst({
    where: { userId, testId, status: "IN_PROGRESS" },
  });
  if (existing) return existing;

  return prisma.attempt.create({
    data: { userId, testId, mode, status: "IN_PROGRESS" },
  });
}

export async function saveAnswer(
  attemptId: string,
  questionId: string,
  data: {
    selectedOptionId?: string | null;
    selectedOptions?: string[];
    natValue?: number | null;
    isMarkedReview?: boolean;
    isVisited?: boolean;
    timeSpent?: number;
  }
) {
  return prisma.attemptAnswer.upsert({
    where: { attemptId_questionId: { attemptId, questionId } },
    create: { attemptId, questionId, ...data },
    update: { ...data, updatedAt: new Date() },
  });
}

export async function submitAttempt(
  attemptId: string,
  answers: Record<string, AttemptAnswer>,
  timeSpent: number
) {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      test: {
        include: {
          testQuestions: {
            include: {
              question: {
                include: {
                  options: { orderBy: { order: "asc" } },
                  natAnswer: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!attempt) throw new Error("Attempt not found");
  if (attempt.status !== "IN_PROGRESS") throw new Error("Attempt already submitted");

  const questions = attempt.test.testQuestions
    .sort((a, b) => a.order - b.order)
    .map((tq) => ({
      ...tq.question,
      marks: tq.marks ?? tq.question.marks,
      negativeMarks: tq.negMarks ?? tq.question.negativeMarks,
    }));

  const scoreResult = calculateScore(questions as any, answers);

  // Save all answers
  for (const qr of scoreResult.questionResults) {
    const answer = answers[qr.questionId] ?? {};
    await prisma.attemptAnswer.upsert({
      where: { attemptId_questionId: { attemptId, questionId: qr.questionId } },
      create: {
        attemptId,
        questionId: qr.questionId,
        selectedOptionId: answer.selectedOptionId,
        selectedOptions: answer.selectedOptions ?? [],
        natValue: answer.natValue,
        isMarkedReview: answer.isMarkedReview ?? false,
        isVisited: answer.isVisited ?? false,
        timeSpent: answer.timeSpent ?? 0,
        isCorrect: qr.isCorrect,
        marksAwarded: qr.marksAwarded,
      },
      update: {
        selectedOptionId: answer.selectedOptionId,
        selectedOptions: answer.selectedOptions ?? [],
        natValue: answer.natValue,
        isMarkedReview: answer.isMarkedReview ?? false,
        isVisited: answer.isVisited ?? true,
        timeSpent: answer.timeSpent ?? 0,
        isCorrect: qr.isCorrect,
        marksAwarded: qr.marksAwarded,
        updatedAt: new Date(),
      },
    });
  }

  // Update attempt
  return prisma.attempt.update({
    where: { id: attemptId },
    data: {
      status: "SUBMITTED",
      submittedAt: new Date(),
      timeSpent,
      score: scoreResult.score,
      maxScore: scoreResult.maxScore,
    },
  });
}

export async function getAttemptResult(attemptId: string) {
  return prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      test: {
        include: {
          subject: { select: { id: true, name: true } },
          topic: { select: { id: true, name: true } },
          testQuestions: {
            orderBy: { order: "asc" },
            include: {
              question: {
                include: {
                  options: { orderBy: { order: "asc" } },
                  natAnswer: true,
                  subject: { select: { id: true, name: true } },
                  topic: { select: { id: true, name: true } },
                },
              },
            },
          },
        },
      },
      answers: true,
    },
  });
}

export async function getUserAttempts(userId: string) {
  return prisma.attempt.findMany({
    where: { userId, status: { not: "IN_PROGRESS" } },
    include: {
      test: {
        select: {
          id: true,
          name: true,
          subject: { select: { name: true } },
          _count: { select: { testQuestions: true } },
        },
      },
    },
    orderBy: { submittedAt: "desc" },
  });
}

export async function getUserAnalytics(userId: string) {
  const attempts = await prisma.attempt.findMany({
    where: { userId, status: "SUBMITTED" },
    include: {
      answers: true,
      test: {
        include: {
          subject: { select: { id: true, name: true } },
          topic: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: { submittedAt: "desc" },
  });

  return attempts;
}
