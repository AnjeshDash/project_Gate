import { requireAuth } from "@/lib/auth/session";
import { Navbar } from "@/components/dashboard/Navbar";
import { getUserAnalytics } from "@/lib/db/attempts";
import Link from "next/link";

export default async function AnalyticsPage() {
  const session = await requireAuth();
  const userId = (session.user as any).id;
  const attempts = await getUserAnalytics(userId);

  const submitted = attempts.filter(a => a.status === "SUBMITTED");
  const totalScore = submitted.reduce((s, a) => s + (a.score ?? 0), 0);
  const totalMax = submitted.reduce((s, a) => s + (a.maxScore ?? 0), 0);
  const avgAccuracy = submitted.length > 0 ? ((totalScore / (totalMax || 1)) * 100).toFixed(1) : "0";

  // Subject performance
  const subjectMap: Record<string, { name: string; scores: number[]; maxes: number[] }> = {};
  for (const a of submitted) {
    const subName = (a.test as any).subject?.name ?? "General";
    const subId = (a.test as any).subject?.id ?? "general";
    if (!subjectMap[subId]) subjectMap[subId] = { name: subName, scores: [], maxes: [] };
    subjectMap[subId].scores.push(a.score ?? 0);
    subjectMap[subId].maxes.push(a.maxScore ?? 0);
  }

  const subjectPerf = Object.entries(subjectMap).map(([id, d]) => ({
    id, name: d.name,
    accuracy: d.maxes.reduce((s, m) => s + m, 0) > 0
      ? Math.round((d.scores.reduce((s, v) => s + v, 0) / d.maxes.reduce((s, m) => s + m, 0)) * 100)
      : 0,
    attempts: d.scores.length,
  })).sort((a, b) => b.accuracy - a.accuracy);

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-white mb-2">Analytics</h1>
        <p className="text-gray-400 mb-8">Track your GATE preparation progress</p>

        {/* Overall stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Tests Completed", value: submitted.length },
            { label: "Total Score", value: `${totalScore.toFixed(1)} / ${totalMax}` },
            { label: "Overall Accuracy", value: `${avgAccuracy}%` },
            { label: "Subjects Covered", value: Object.keys(subjectMap).length },
          ].map(({ label, value }) => (
            <div key={label} className="bg-gray-900 border border-gray-700 rounded-xl p-4">
              <div className="text-xl font-bold text-white">{value}</div>
              <div className="text-sm text-gray-400 mt-0.5">{label}</div>
            </div>
          ))}
        </div>

        {submitted.length === 0 ? (
          <div className="text-center py-16 bg-gray-900 border border-gray-700 rounded-xl">
            <p className="text-gray-400 mb-3">No tests completed yet.</p>
            <Link href="/subjects" className="text-indigo-400 hover:text-indigo-300">Start a test →</Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {/* Subject performance */}
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-white mb-4">Subject Performance</h2>
              <div className="space-y-4">
                {subjectPerf.map(sub => (
                  <div key={sub.id}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-gray-300">{sub.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 text-xs">{sub.attempts} tests</span>
                        <span className={`font-semibold ${sub.accuracy >= 70 ? "text-emerald-400" : sub.accuracy >= 40 ? "text-amber-400" : "text-red-400"}`}>{sub.accuracy}%</span>
                      </div>
                    </div>
                    <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${sub.accuracy >= 70 ? "bg-emerald-500" : sub.accuracy >= 40 ? "bg-amber-500" : "bg-red-500"}`} style={{ width: `${sub.accuracy}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent tests */}
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-white mb-4">Recent Tests</h2>
              <div className="space-y-3">
                {submitted.slice(0, 8).map(a => {
                  const pct = a.maxScore ? Math.round(((a.score ?? 0) / a.maxScore) * 100) : 0;
                  return (
                    <Link key={a.id} href={`/results/${a.id}`} className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0 hover:opacity-80 transition-opacity">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-white truncate">{(a.test as any).name}</div>
                        <div className="text-xs text-gray-500">{a.submittedAt?.toLocaleDateString()}</div>
                      </div>
                      <div className="text-right flex-shrink-0 ml-4">
                        <div className={`font-semibold text-sm ${pct >= 70 ? "text-emerald-400" : pct >= 40 ? "text-amber-400" : "text-red-400"}`}>{(a.score ?? 0).toFixed(1)}</div>
                        <div className="text-xs text-gray-500">{pct}%</div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
