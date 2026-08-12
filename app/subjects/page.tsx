import { requireAuth } from "@/lib/auth/session";
import { Navbar } from "@/components/dashboard/Navbar";
import { getEnabledSubjects } from "@/lib/db/subjects";
import Link from "next/link";

export default async function SubjectsPage() {
  await requireAuth();
  const subjects = await getEnabledSubjects();
  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-white mb-2">Subjects</h1>
        <p className="text-gray-400 mb-8">Choose a subject to start practising</p>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {subjects.map(sub => (
            <Link key={sub.id} href={`/subjects/${sub.id}`} className="bg-gray-900 border border-gray-700 rounded-xl p-6 hover:border-indigo-500 transition-all group">
              <div className="flex items-start justify-between mb-3">
                <h2 className="text-lg font-semibold text-white group-hover:text-indigo-400 transition-colors">{sub.name}</h2>
                <svg className="w-5 h-5 text-gray-600 group-hover:text-indigo-400 flex-shrink-0 mt-0.5 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/></svg>
              </div>
              {sub.description && <p className="text-sm text-gray-500 mb-4">{sub.description}</p>}
              <div className="space-y-2">
                {sub.topics.slice(0, 4).map(t => (
                  <div key={t.id} className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">{t.name}</span>
                    <span className="text-gray-600">{t._count.tests} tests</span>
                  </div>
                ))}
                {sub.topics.length > 4 && <div className="text-xs text-gray-600">+{sub.topics.length - 4} more topics</div>}
              </div>
              <div className="mt-4 pt-4 border-t border-gray-800 flex gap-4 text-xs text-gray-500">
                <span>{sub.topics.length} topics</span>
                <span>{sub.topics.reduce((s, t) => s + t._count.tests, 0)} tests</span>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
