import { requireAdmin } from "@/lib/auth/session";
import { Navbar } from "@/components/dashboard/Navbar";
import prisma from "@/lib/db/client";
import Link from "next/link";

export default async function AdminPage() {
  await requireAdmin();
  const [subjects, topics, tests, questions, users, attempts] = await Promise.all([
    prisma.subject.count(),
    prisma.topic.count(),
    prisma.test.count(),
    prisma.question.count(),
    prisma.user.count(),
    prisma.attempt.count({ where: { status: "SUBMITTED" } }),
  ]);

  const adminSections = [
    { title: "Subjects", count: subjects, href: "/admin/subjects", icon: "M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253", color: "indigo" },
    { title: "Topics", count: topics, href: "/admin/topics", icon: "M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z", color: "blue" },
    { title: "Tests", count: tests, href: "/admin/tests", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", color: "purple" },
    { title: "Questions", count: questions, href: "/admin/questions", icon: "M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z", color: "amber" },
    { title: "Users", count: users, href: "/admin/subjects", icon: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z", color: "emerald" },
    { title: "Attempts", count: attempts, href: "/admin/subjects", icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z", color: "red" },
  ];

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-amber-500/20 text-amber-400 text-xs px-2 py-0.5 rounded font-medium">ADMIN</span>
            <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          </div>
          <p className="text-gray-400">Manage content, questions, and tests</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
          {adminSections.map(s => (
            <Link key={s.title} href={s.href} className={`bg-${s.color}-900/20 border border-${s.color}-800/40 rounded-xl p-5 hover:border-${s.color}-500/60 transition-colors group`}>
              <div className={`text-3xl font-bold text-${s.color}-400 mb-2`}>{s.count}</div>
              <div className="text-white font-medium group-hover:text-white/80">{s.title}</div>
            </Link>
          ))}
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <Link href="/admin/questions/new" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl p-5 flex items-center gap-3 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
            <div><div className="font-semibold">Add Question</div><div className="text-sm text-indigo-200">Create new question</div></div>
          </Link>
          <Link href="/admin/tests" className="bg-gray-800 hover:bg-gray-700 text-white rounded-xl p-5 flex items-center gap-3 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
            <div><div className="font-semibold">Manage Tests</div><div className="text-sm text-gray-400">Create & publish</div></div>
          </Link>
          <Link href="/admin/questions" className="bg-gray-800 hover:bg-gray-700 text-white rounded-xl p-5 flex items-center gap-3 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/></svg>
            <div><div className="font-semibold">Import JSON</div><div className="text-sm text-gray-400">Bulk import questions</div></div>
          </Link>
        </div>
      </main>
    </div>
  );
}
