import { requireAuth } from "@/lib/auth/session";
import { Navbar } from "@/components/dashboard/Navbar";
import prisma from "@/lib/db/client";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui";

export default async function SubjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAuth();
  const { id } = await params;
  const subject = await prisma.subject.findUnique({
    where: { id },
    include: {
      topics: {
        where: { enabled: true },
        orderBy: { order: "asc" },
        include: {
          tests: { where: { isPublished: true }, orderBy: { order: "asc" }, select: { id: true, name: true, duration: true, difficulty: true, totalMarks: true, _count: { select: { testQuestions: true } } } },
        },
      },
    },
  });
  if (!subject) notFound();

  const diffColor = { EASY: "success", MEDIUM: "warning", HARD: "danger" } as const;

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-8">
          <Link href="/subjects" className="text-sm text-gray-500 hover:text-gray-300 mb-3 inline-flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
            Subjects
          </Link>
          <h1 className="text-3xl font-bold text-white">{subject.name}</h1>
          {subject.description && <p className="text-gray-400 mt-2">{subject.description}</p>}
        </div>
        <div className="space-y-6">
          {subject.topics.map(topic => (
            <div key={topic.id} className="bg-gray-900 border border-gray-700 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-800">
                <h2 className="text-lg font-semibold text-white">{topic.name}</h2>
                {topic.description && <p className="text-sm text-gray-500 mt-1">{topic.description}</p>}
              </div>
              {topic.tests.length === 0 ? (
                <div className="px-6 py-4 text-sm text-gray-500">No tests available yet.</div>
              ) : (
                <div className="divide-y divide-gray-800">
                  {topic.tests.map(test => (
                    <div key={test.id} className="px-6 py-4 flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-white">{test.name}</div>
                        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                          <span>{test._count.testQuestions}Q</span>
                          <span>{test.duration} min</span>
                          <span>{test.totalMarks} marks</span>
                          <Badge variant={diffColor[test.difficulty]}>{test.difficulty}</Badge>
                        </div>
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        <Link href={`/test/${test.id}?mode=PRACTICE`} className="text-xs px-3 py-1.5 rounded-lg border border-gray-600 text-gray-300 hover:border-gray-400 transition-colors">Practice</Link>
                        <Link href={`/test/${test.id}?mode=EXAM`} className="text-xs px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors">Start Exam</Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
