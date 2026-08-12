import { requireAdmin } from "@/lib/auth/session";
import { Navbar } from "@/components/dashboard/Navbar";
import prisma from "@/lib/db/client";
import { AdminTopicsClient } from "./AdminTopicsClient";

export default async function AdminTopicsPage() {
  await requireAdmin();
  const [topics, subjects] = await Promise.all([
    prisma.topic.findMany({ orderBy: [{ subjectId: "asc" }, { order: "asc" }], include: { subject: { select: { name: true } }, _count: { select: { tests: true, questions: true } } } }),
    prisma.subject.findMany({ orderBy: { order: "asc" } }),
  ]);
  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-8">
        <AdminTopicsClient initialTopics={topics as any} subjects={subjects} />
      </main>
    </div>
  );
}
