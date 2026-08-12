import { requireAdmin } from "@/lib/auth/session";
import { Navbar } from "@/components/dashboard/Navbar";
import { AdminQuestionsClient } from "./AdminQuestionsClient";
import prisma from "@/lib/db/client";
import Link from "next/link";
import { Button } from "@/components/ui";

export default async function AdminQuestionsPage() {
  await requireAdmin();
  const [subjects, topics] = await Promise.all([
    prisma.subject.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
    prisma.topic.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true, subjectId: true } }),
  ]);
  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1 text-sm text-gray-500">
              <Link href="/admin" className="hover:text-gray-300">Admin</Link> › <span className="text-white">Questions</span>
            </div>
            <h1 className="text-2xl font-bold text-white">Question Bank</h1>
          </div>
          <Link href="/admin/questions/new"><Button>+ New Question</Button></Link>
        </div>
        <AdminQuestionsClient subjects={subjects} topics={topics} />
      </main>
    </div>
  );
}
