import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import prisma from "@/lib/db/client";
import { QuestionImportSchema } from "@/lib/validation/schemas";
import { z } from "zod";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== "ADMIN") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  
  const { questions, subjectId, topicId, testId } = await req.json();
  const results = { created: 0, errors: [] as string[] };

  for (const raw of questions) {
    try {
      const q = QuestionImportSchema.parse(raw);
      const labels = ["A", "B", "C", "D", "E"];
      
      const created = await prisma.question.create({
        data: {
          externalId: q.id,
          type: q.type,
          content: q.question,
          subjectId,
          topicId,
          difficulty: q.difficulty ?? "MEDIUM",
          marks: q.marks ?? 1,
          negativeMarks: q.negativeMarks ?? (q.type === "MCQ" ? (q.marks === 2 ? 0.667 : 0.333) : 0),
          explanation: q.explanation,
          tags: q.tags ?? [],
          options: q.options ? {
            create: q.options.map((opt, i) => ({
              label: labels[i] ?? String(i + 1),
              content: opt,
              order: i,
              isCorrect: q.type === "MCQ" ? i === q.answer : q.type === "MSQ" ? (Array.isArray(q.answer) ? q.answer.includes(i) : false) : false,
            }))
          } : undefined,
          natAnswer: q.type === "NAT" && q.natAnswer ? {
            create: {
              exactValue: q.natAnswer.exact,
              minValue: q.natAnswer.min,
              maxValue: q.natAnswer.max,
              decimalPlaces: q.natAnswer.decimalPlaces ?? 2,
            }
          } : undefined,
        }
      });

      if (testId) {
        const count = await prisma.testQuestion.count({ where: { testId } });
        await prisma.testQuestion.create({ data: { testId, questionId: created.id, order: count } });
      }

      results.created++;
    } catch (e: any) {
      results.errors.push(`Q${results.created + results.errors.length + 1}: ${e.message}`);
    }
  }

  return NextResponse.json(results);
}
