import prisma from "./client";
import type { SubjectInput } from "@/lib/validation/schemas";

export async function getAllSubjects() {
  return prisma.subject.findMany({
    orderBy: { order: "asc" },
    include: {
      _count: { select: { topics: true, questions: true, tests: true } },
    },
  });
}

export async function getEnabledSubjects() {
  return prisma.subject.findMany({
    where: { enabled: true },
    orderBy: { order: "asc" },
    include: {
      topics: {
        where: { enabled: true },
        orderBy: { order: "asc" },
        include: { _count: { select: { tests: true, questions: true } } },
      },
    },
  });
}

export async function getSubjectBySlug(slug: string) {
  return prisma.subject.findUnique({
    where: { slug },
    include: {
      topics: {
        where: { enabled: true },
        orderBy: { order: "asc" },
        include: {
          tests: { where: { isPublished: true }, orderBy: { order: "asc" } },
          _count: { select: { questions: true } },
        },
      },
    },
  });
}

export async function createSubject(data: SubjectInput) {
  return prisma.subject.create({ data });
}

export async function updateSubject(id: string, data: Partial<SubjectInput>) {
  return prisma.subject.update({ where: { id }, data });
}

export async function deleteSubject(id: string) {
  return prisma.subject.delete({ where: { id } });
}

export async function reorderSubjects(ids: string[]) {
  const updates = ids.map((id, index) =>
    prisma.subject.update({ where: { id }, data: { order: index } })
  );
  return prisma.$transaction(updates);
}
