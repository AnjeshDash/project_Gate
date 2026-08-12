import { requireAuth } from "@/lib/auth/session";
import { Navbar } from "@/components/dashboard/Navbar";
import prisma from "@/lib/db/client";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await requireAuth();
  const userId = (session.user as any).id;

  const [subjects, recentAttempts, stats] = await Promise.all([
    prisma.subject.findMany({ where: { enabled: true }, orderBy: { order: "asc" }, include: { _count: { select: { topics: true, tests: true } } } }),
    prisma.attempt.findMany({ where: { userId, status: { not: "IN_PROGRESS" } }, include: { test: { select: { name: true, subject: { select: { name: true } } } } }, orderBy: { submittedAt: "desc" }, take: 5 }),
    prisma.attempt.aggregate({ where: { userId, status: "SUBMITTED" }, _count: true, _avg: { score: true } }),
  ]);

  const totalAttempts = stats._count;
  const avgScore = stats._avg.score ?? 0;

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Welcome back, {session.user?.name?.split(" ")[0]} 👋</h1>
          <p className="text-gray-400 mt-1">Ready for your GATE 2027 preparation?</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Tests Taken", value: totalAttempts, color: "indigo" },
            { label: "Avg Score", value: avgScore.toFixed(1), color: "emerald" },
            { label: "Subjects", value: subjects.length, color: "blue" },
            { label: "Tests Available", value: subjects.reduce((s, sub) => s + sub._count.tests, 0), color: "purple" },
          ].map(({ label, value, color }) => (
            <div key={label} className={`bg-${color}-900/20 border border-${color}-800/50 rounded-xl p-4`}>
              <div className={`text-2xl font-bold text-${color}-400`}>{value}</div>
              <div className="text-sm text-gray-400 mt-0.5">{label}</div>
            </div>
          ))}
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Subjects */}
          <div className="md:col-span-2">
            <h2 className="text-lg font-semibold text-white mb-4">Subjects</h2>
            <div className="grid grid-cols-2 gap-3">
              {subjects.map(sub => (
                <Link key={sub.id} href={`/subjects/${sub.id}`} className="bg-gray-900 border border-gray-700 rounded-xl p-4 hover:border-indigo-600 transition-colors group">
                  <div className="font-medium text-white group-hover:text-indigo-400 transition-colors text-sm">{sub.name}</div>
                  <div className="text-xs text-gray-500 mt-1">{sub._count.topics} topics · {sub._count.tests} tests</div>
                </Link>
              ))}
            </div>
          </div>

          {/* Recent Attempts */}
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">Recent Tests</h2>
            <div className="space-y-3">
              {recentAttempts.length === 0 ? (
                <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 text-center">
                  <p className="text-gray-400 text-sm">No tests taken yet.</p>
                  <Link href="/subjects" className="text-indigo-400 text-sm hover:text-indigo-300">Browse subjects →</Link>
                </div>
              ) : recentAttempts.map(a => (
                <Link key={a.id} href={`/results/${a.id}`} className="block bg-gray-900 border border-gray-700 rounded-xl p-4 hover:border-gray-500 transition-colors">
                  <div className="text-sm font-medium text-white truncate">{a.test.name}</div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-gray-500">{a.test.subject?.name}</span>
                    <span className={`text-sm font-bold ${(a.score ?? 0) >= 0 ? "text-emerald-400" : "text-red-400"}`}>{(a.score ?? 0).toFixed(1)}</span>
                  </div>
                </Link>
              ))}
              {recentAttempts.length > 0 && (
                <Link href="/analytics" className="block text-center text-sm text-indigo-400 hover:text-indigo-300 py-2">View all analytics →</Link>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
