import { requireAuth } from "@/lib/auth/session";
import { Navbar } from "@/components/dashboard/Navbar";
import { QuestionBankClient } from "./QuestionBankClient";
import prisma from "@/lib/db/client";

export default async function QuestionBankPage() {
  await requireAuth();
  const [subjects, topics] = await Promise.all([
    prisma.subject.findMany({ where: { enabled: true }, orderBy: { order: "asc" }, select: { id: true, name: true } }),
    prisma.topic.findMany({ where: { enabled: true }, orderBy: { order: "asc" }, select: { id: true, name: true, subjectId: true } }),
  ]);
  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <QuestionBankClient subjects={subjects} topics={topics} />
    </div>
  );
}
