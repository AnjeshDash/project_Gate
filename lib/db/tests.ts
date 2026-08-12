import prisma from "./client";
import type { TestInput } from "@/lib/validation/schemas";

const testInclude = {
  subject: { select: { id: true, name: true } },
  topic: { select: { id: true, name: true, subject: { select: { id: true, name: true } } } },
  _count: { select: { testQuestions: true, attempts: true } },
};

export async function getTests(filter: { subjectId?: string; topicId?: string; published?: boolean } = {}) {
  const where: any = {};
  if (filter.subjectId) where.subjectId = filter.subjectId;
  if (filter.topicId) where.topicId = filter.topicId;
  if (filter.published !== undefined) where.isPublished = filter.published;

  return prisma.test.findMany({ where, include: testInclude, orderBy: { order: "asc" } });
}

export async function getTestById(id: string, includeQuestions = false) {
  return prisma.test.findUnique({
    where: { id },
    include: {
      ...testInclude,
      testQuestions: includeQuestions
        ? {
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
          }
        : false,
    },
  });
}

export async function createTest(data: TestInput) {
  return prisma.test.create({ data, include: testInclude });
}

export async function updateTest(id: string, data: Partial<TestInput>) {
  return prisma.test.update({ where: { id }, data, include: testInclude });
}

export async function deleteTest(id: string) {
  return prisma.test.delete({ where: { id } });
}

export async function addQuestionToTest(testId: string, questionId: string, order?: number) {
  const count = await prisma.testQuestion.count({ where: { testId } });
  return prisma.testQuestion.create({
    data: { testId, questionId, order: order ?? count },
  });
}

export async function removeQuestionFromTest(testId: string, questionId: string) {
  return prisma.testQuestion.deleteMany({ where: { testId, questionId } });
}

export async function reorderTestQuestions(testId: string, questionIds: string[]) {
  const updates = questionIds.map((questionId, index) =>
    prisma.testQuestion.update({
      where: { testId_questionId: { testId, questionId } },
      data: { order: index },
    })
  );
  return prisma.$transaction(updates);
}

export async function duplicateTest(id: string) {
  const test = await getTestById(id, true);
  if (!test) throw new Error("Test not found");

  const newTest = await prisma.test.create({
    data: {
      name: `${test.name} (Copy)`,
      slug: `${test.slug}-copy-${Date.now()}`,
      description: test.description,
      instructions: test.instructions,
      subjectId: test.subjectId,
      topicId: test.topicId,
      duration: test.duration,
      difficulty: test.difficulty,
      isPublished: false,
      isFullTest: test.isFullTest,
    },
  });

  if ((test as any).testQuestions?.length) {
    await prisma.testQuestion.createMany({
      data: (test as any).testQuestions.map((tq: any) => ({
        testId: newTest.id,
        questionId: tq.questionId,
        order: tq.order,
        marks: tq.marks,
        negMarks: tq.negMarks,
      })),
    });
  }

  return newTest;
}

export async function updateTestTotalMarks(testId: string) {
  const tqs = await prisma.testQuestion.findMany({
    where: { testId },
    include: { question: { select: { marks: true } } },
  });
  const totalMarks = tqs.reduce((sum, tq) => sum + (tq.marks ?? tq.question.marks), 0);
  return prisma.test.update({ where: { id: testId }, data: { totalMarks } });
}
