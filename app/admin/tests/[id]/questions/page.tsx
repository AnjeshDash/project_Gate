import { requireAdmin } from "@/lib/auth/session";
import { Navbar } from "@/components/dashboard/Navbar";
import { getTestById } from "@/lib/db/tests";
import { notFound } from "next/navigation";
import { TestQuestionsClient } from "./TestQuestionsClient";
import prisma from "@/lib/db/client";

export default async function TestQuestionsPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [test, subjects, topics] = await Promise.all([
    getTestById(id, true),
    prisma.subject.findMany({ orderBy: { order: "asc" } }),
    prisma.topic.findMany({ orderBy: { order: "asc" } }),
  ]);
  if (!test) notFound();
  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <TestQuestionsClient test={test as any} subjects={subjects} topics={topics} />
      </main>
    </div>
  );
}
