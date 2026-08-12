import { requireAdmin } from "@/lib/auth/session";
import { Navbar } from "@/components/dashboard/Navbar";
import { AdminTestsClient } from "./AdminTestsClient";
import prisma from "@/lib/db/client";

export default async function AdminTestsPage() {
  await requireAdmin();
  const [tests, subjects, topics] = await Promise.all([
    prisma.test.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        subject: { select: { name: true } },
        topic: { select: { name: true } },
        _count: { select: { testQuestions: true, attempts: true } },
      },
    }),
    prisma.subject.findMany({ orderBy: { order: "asc" } }),
    prisma.topic.findMany({ orderBy: { order: "asc" }, include: { subject: { select: { name: true } } } }),
  ]);
  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <AdminTestsClient initialTests={tests as any} subjects={subjects} topics={topics} />
      </main>
    </div>
  );
}
