import prisma from "./client";
import type { QuestionInput } from "@/lib/validation/schemas";

export interface QuestionFilter {
  search?: string;
  subjectId?: string;
  topicId?: string;
  difficulty?: "EASY" | "MEDIUM" | "HARD";
  type?: "MCQ" | "MSQ" | "NAT";
  tags?: string[];
  page?: number;
  pageSize?: number;
  isActive?: boolean;
}

const questionInclude = {
  subject: { select: { id: true, name: true } },
  topic: { select: { id: true, name: true } },
  options: { orderBy: { order: "asc" as const } },
  natAnswer: true,
  msqAnswers: true,
};

export async function getQuestions(filter: QuestionFilter = {}) {
  const { search, subjectId, topicId, difficulty, type, page = 1, pageSize = 20, isActive } = filter;

  const where: any = {};
  if (isActive !== undefined) where.isActive = isActive;
  if (subjectId) where.subjectId = subjectId;
  if (topicId) where.topicId = topicId;
  if (difficulty) where.difficulty = difficulty;
  if (type) where.type = type;
  if (search) {
    where.OR = [
      { content: { contains: search, mode: "insensitive" } },
      { tags: { has: search } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.question.findMany({
      where,
      include: questionInclude,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.question.count({ where }),
  ]);

  return { data, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function getQuestionById(id: string) {
  return prisma.question.findUnique({ where: { id }, include: questionInclude });
}

export async function createQuestion(data: QuestionInput) {
  const { options, natAnswer, mcqCorrectOptionIndex, msqCorrectOptionIndices, ...questionData } = data;

  return prisma.question.create({
    data: {
      ...questionData,
      options: {
        create: (options ?? []).map((opt, i) => ({
          ...opt,
          isCorrect:
            data.type === "MCQ"
              ? i === mcqCorrectOptionIndex
              : data.type === "MSQ"
              ? (msqCorrectOptionIndices ?? []).includes(i)
              : false,
        })),
      },
      natAnswer: natAnswer && data.type === "NAT" ? { create: natAnswer } : undefined,
    },
    include: questionInclude,
  });
}

export async function updateQuestion(id: string, data: QuestionInput) {
  const { options, natAnswer, mcqCorrectOptionIndex, msqCorrectOptionIndices, ...questionData } = data;

  // Delete old options and recreate
  await prisma.questionOption.deleteMany({ where: { questionId: id } });
  await prisma.natAnswer.deleteMany({ where: { questionId: id } });
  await prisma.msqAnswer.deleteMany({ where: { questionId: id } });

  return prisma.question.update({
    where: { id },
    data: {
      ...questionData,
      options: {
        create: (options ?? []).map((opt, i) => ({
          label: opt.label,
          content: opt.content,
          order: opt.order,
          isCorrect:
            data.type === "MCQ"
              ? i === mcqCorrectOptionIndex
              : data.type === "MSQ"
              ? (msqCorrectOptionIndices ?? []).includes(i)
              : false,
        })),
      },
      natAnswer: natAnswer && data.type === "NAT" ? { create: natAnswer } : undefined,
    },
    include: questionInclude,
  });
}

export async function deleteQuestion(id: string) {
  return prisma.question.delete({ where: { id } });
}

export async function getBookmarkedQuestions(userId: string) {
  return prisma.bookmark.findMany({
    where: { userId },
    include: { question: { include: questionInclude } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getWrongQuestions(userId: string) {
  const answers = await prisma.attemptAnswer.findMany({
    where: { attempt: { userId }, isCorrect: false },
    include: { question: { include: questionInclude } },
    distinct: ["questionId"],
    orderBy: { createdAt: "desc" },
  });
  return answers.map((a) => a.question);
}

export async function toggleBookmark(userId: string, questionId: string) {
  const existing = await prisma.bookmark.findUnique({
    where: { userId_questionId: { userId, questionId } },
  });

  if (existing) {
    await prisma.bookmark.delete({ where: { id: existing.id } });
    return { bookmarked: false };
  } else {
    await prisma.bookmark.create({ data: { userId, questionId } });
    return { bookmarked: true };
  }
}
