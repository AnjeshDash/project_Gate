import { requireAdmin } from "@/lib/auth/session";
import { Navbar } from "@/components/dashboard/Navbar";
import { QuestionEditor } from "@/components/admin/QuestionEditor";
import { getQuestionById } from "@/lib/db/questions";
import prisma from "@/lib/db/client";
import { notFound } from "next/navigation";

export default async function EditQuestionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [question, subjects, topics] = await Promise.all([
    getQuestionById(id),
    prisma.subject.findMany({ orderBy: { order: "asc" } }),
    prisma.topic.findMany({ orderBy: { order: "asc" }, include: { subject: { select: { name: true } } } }),
  ]);
  if (!question) notFound();
  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <QuestionEditor subjects={subjects} topics={topics} question={question as any} />
      </main>
    </div>
  );
}
