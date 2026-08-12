"use client";
import { useState } from "react";
import { Button, Badge, Input, Select, Spinner } from "@/components/ui";
import Link from "next/link";
import toast from "react-hot-toast";

export function TestQuestionsClient({ test, subjects, topics }: { test: any; subjects: any[]; topics: any[] }) {
  const [testQs, setTestQs] = useState<any[]>(test.testQuestions ?? []);
  const [filter, setFilter] = useState({ subjectId: test.subjectId ?? "", topicId: test.topicId ?? "", type: "", search: "" });
  const [bankQs, setBankQs] = useState<any[]>([]);
  const [bankLoading, setBankLoading] = useState(false);
  const [showBank, setShowBank] = useState(false);

  const filteredTopics = filter.subjectId ? topics.filter(t => t.subjectId === filter.subjectId) : topics;

  const searchBank = async () => {
    setBankLoading(true);
    const params = new URLSearchParams();
    if (filter.subjectId) params.set("subjectId", filter.subjectId);
    if (filter.topicId) params.set("topicId", filter.topicId);
    if (filter.type) params.set("type", filter.type);
    if (filter.search) params.set("search", filter.search);
    params.set("pageSize", "50");
    const res = await fetch(`/api/questions?${params}`);
    const data = await res.json();
    setBankQs(data.data ?? []);
    setBankLoading(false);
    setShowBank(true);
  };

  const addQuestion = async (qId: string) => {
    const res = await fetch(`/api/tests/${test.id}/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: qId }),
    });
    if (!res.ok) { toast.error("Failed to add"); return; }
    toast.success("Added!");
    const updated = await fetch(`/api/tests/${test.id}`).then(r => r.json());
    setTestQs(updated.testQuestions ?? []);
  };

  const removeQuestion = async (qId: string) => {
    await fetch(`/api/tests/${test.id}/questions`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: qId }),
    });
    setTestQs(prev => prev.filter(tq => tq.question.id !== qId));
    toast.success("Removed");
  };

  const inTest = new Set(testQs.map(tq => tq.question.id));
  const diffColor = { EASY: "success", MEDIUM: "warning", HARD: "danger" } as const;

  return (
    <div>
      <div className="flex items-center gap-2 mb-1 text-sm text-gray-500">
        <Link href="/admin" className="hover:text-gray-300">Admin</Link> ›
        <Link href="/admin/tests" className="hover:text-gray-300">Tests</Link> ›
        <span className="text-white">{test.name}</span>
      </div>
      <div className="flex items-center justify-between mb-6 mt-2">
        <div>
          <h1 className="text-xl font-bold text-white">{test.name}</h1>
          <p className="text-sm text-gray-500">{testQs.length} questions · {test.duration}min · {test.totalMarks} marks</p>
        </div>
        <Link href="/admin/tests"><Button variant="secondary" size="sm">← Back to Tests</Button></Link>
      </div>

      {/* Current questions */}
      <div className="mb-6">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">Questions in this test ({testQs.length})</h2>
        {testQs.length === 0 ? (
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-8 text-center text-gray-500">No questions added yet. Search the bank below.</div>
        ) : (
          <div className="space-y-2">
            {testQs.sort((a, b) => a.order - b.order).map((tq, i) => {
              const q = tq.question;
              return (
                <div key={q.id} className="bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 flex items-center gap-3">
                  <span className="text-gray-600 text-sm w-6">{i + 1}.</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex gap-2 mb-0.5">
                      <Badge variant={q.type === "MCQ" ? "info" : q.type === "MSQ" ? "warning" : "default"}>{q.type}</Badge>
                      <Badge variant={diffColor[q.difficulty as keyof typeof diffColor]}>{q.difficulty}</Badge>
                      <span className="text-xs text-gray-500">{q.marks}M</span>
                    </div>
                    <p className="text-sm text-gray-300 truncate">{q.content.replace(/\$[^$]+\$/g, "[math]").substring(0, 100)}</p>
                  </div>
                  <button onClick={() => removeQuestion(q.id)} className="text-xs px-2.5 py-1.5 rounded-lg border border-red-800 text-red-400 hover:bg-red-900/20 flex-shrink-0">Remove</button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Question Bank Search */}
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">Add from Question Bank</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
          <Input placeholder="Search..." value={filter.search} onChange={e => setFilter(f => ({ ...f, search: e.target.value }))} />
          <Select value={filter.subjectId} onChange={e => setFilter(f => ({ ...f, subjectId: e.target.value, topicId: "" }))}>
            <option value="">All Subjects</option>
            {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Select value={filter.topicId} onChange={e => setFilter(f => ({ ...f, topicId: e.target.value }))}>
            <option value="">All Topics</option>
            {filteredTopics.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
          <Button onClick={searchBank}>Search</Button>
        </div>
        {bankLoading ? <div className="flex justify-center py-6"><Spinner /></div> : showBank && (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {bankQs.map(q => (
              <div key={q.id} className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors ${inTest.has(q.id) ? "border-emerald-800/50 bg-emerald-900/10" : "border-gray-700 hover:border-gray-500"}`}>
                <div className="flex-1 min-w-0">
                  <div className="flex gap-2 mb-0.5">
                    <Badge variant={q.type === "MCQ" ? "info" : q.type === "MSQ" ? "warning" : "default"}>{q.type}</Badge>
                    <span className="text-xs text-gray-500">{q.marks}M</span>
                    {q.topic && <span className="text-xs text-gray-600">{q.topic.name}</span>}
                  </div>
                  <p className="text-sm text-gray-300 truncate">{q.content.replace(/\$[^$]+\$/g, "[math]").substring(0, 100)}</p>
                </div>
                {inTest.has(q.id) ? (
                  <span className="text-xs text-emerald-400 flex-shrink-0">✓ Added</span>
                ) : (
                  <button onClick={() => addQuestion(q.id)} className="text-xs px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white flex-shrink-0">Add</button>
                )}
              </div>
            ))}
            {bankQs.length === 0 && <div className="text-center py-8 text-gray-500">No questions found.</div>}
          </div>
        )}
      </div>
    </div>
  );
}
