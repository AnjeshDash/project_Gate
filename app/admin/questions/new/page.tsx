import { requireAdmin } from "@/lib/auth/session";
import { Navbar } from "@/components/dashboard/Navbar";
import { QuestionEditor } from "@/components/admin/QuestionEditor";
import prisma from "@/lib/db/client";

export default async function NewQuestionPage() {
  await requireAdmin();
  const [subjects, topics] = await Promise.all([
    prisma.subject.findMany({ orderBy: { order: "asc" } }),
    prisma.topic.findMany({ orderBy: { order: "asc" }, include: { subject: { select: { name: true } } } }),
  ]);
  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <QuestionEditor subjects={subjects} topics={topics} />
      </main>
    </div>
  );
}
