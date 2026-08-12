"use client";
import { useState, useEffect, useCallback } from "react";
import { Input, Select, Badge, Button, Spinner } from "@/components/ui";
import Link from "next/link";
import toast from "react-hot-toast";

const diffColor = { EASY: "success", MEDIUM: "warning", HARD: "danger" } as const;

export function AdminQuestionsClient({ subjects, topics }: { subjects: any[]; topics: any[] }) {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ search: "", subjectId: "", topicId: "", type: "", difficulty: "", page: 1 });
  const [total, setTotal] = useState(0);
  const [importJson, setImportJson] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [importing, setImporting] = useState(false);

  const filteredTopics = filter.subjectId ? topics.filter(t => t.subjectId === filter.subjectId) : topics;

  const fetchQ = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    Object.entries(filter).forEach(([k, v]) => v && params.set(k, v.toString()));
    const res = await fetch(`/api/questions?${params}`);
    const data = await res.json();
    setQuestions(data.data ?? []);
    setTotal(data.total ?? 0);
    setLoading(false);
  }, [filter]);

  useEffect(() => { fetchQ(); }, [fetchQ]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this question?")) return;
    await fetch(`/api/questions/${id}`, { method: "DELETE" });
    toast.success("Deleted");
    fetchQ();
  };

  const handleImport = async () => {
    setImporting(true);
    try {
      const parsed = JSON.parse(importJson);
      const questions = Array.isArray(parsed) ? parsed : [parsed];
      const res = await fetch("/api/questions/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions, subjectId: filter.subjectId || undefined, topicId: filter.topicId || undefined }),
      });
      const result = await res.json();
      toast.success(`Imported ${result.created} questions`);
      if (result.errors?.length) toast.error(`${result.errors.length} errors`);
      setShowImport(false);
      setImportJson("");
      fetchQ();
    } catch (e: any) {
      toast.error("Invalid JSON: " + e.message);
    } finally {
      setImporting(false);
    }
  };

  const handleExport = async () => {
    const params = new URLSearchParams();
    if (filter.subjectId) params.set("subjectId", filter.subjectId);
    const res = await fetch(`/api/questions/export?${params}`);
    const data = await res.json();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "questions.json"; a.click();
    toast.success("Exported!");
  };

  return (
    <>
      {/* Filters */}
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 mb-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-3">
          <div className="md:col-span-2"><Input placeholder="Search..." value={filter.search} onChange={e => setFilter(f => ({ ...f, search: e.target.value, page: 1 }))} /></div>
          <Select value={filter.subjectId} onChange={e => setFilter(f => ({ ...f, subjectId: e.target.value, topicId: "", page: 1 }))}>
            <option value="">All Subjects</option>
            {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Select value={filter.topicId} onChange={e => setFilter(f => ({ ...f, topicId: e.target.value, page: 1 }))}>
            <option value="">All Topics</option>
            {filteredTopics.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
          <Select value={filter.type} onChange={e => setFilter(f => ({ ...f, type: e.target.value, page: 1 }))}>
            <option value="">All Types</option>
            <option value="MCQ">MCQ</option><option value="MSQ">MSQ</option><option value="NAT">NAT</option>
          </Select>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-400">{total} questions</span>
          <div className="flex gap-2">
            <button onClick={() => setShowImport(v => !v)} className="text-xs px-3 py-1.5 rounded-lg border border-gray-600 text-gray-300 hover:border-gray-400">Import JSON</button>
            <button onClick={handleExport} className="text-xs px-3 py-1.5 rounded-lg border border-gray-600 text-gray-300 hover:border-gray-400">Export JSON</button>
          </div>
        </div>
        {showImport && (
          <div className="mt-4 space-y-3">
            <textarea value={importJson} onChange={e => setImportJson(e.target.value)} className="w-full h-40 bg-gray-950 border border-gray-600 rounded-lg p-3 text-sm text-green-300 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder={'[{"type":"MCQ","question":"...","options":["A","B","C","D"],"answer":0,"marks":1}]'} />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleImport} loading={importing}>Import</Button>
              <Button size="sm" variant="secondary" onClick={() => setShowImport(false)}>Cancel</Button>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : (
        <div className="space-y-2">
          {questions.map((q, i) => (
            <div key={q.id} className="bg-gray-900 border border-gray-700 rounded-xl px-5 py-4 flex items-start gap-4">
              <span className="text-gray-600 text-sm flex-shrink-0 mt-0.5">{((filter.page - 1) * 20) + i + 1}.</span>
              <div className="flex-1 min-w-0">
                <div className="flex gap-2 mb-1.5 flex-wrap">
                  <Badge variant={q.type === "MCQ" ? "info" : q.type === "MSQ" ? "warning" : "default"}>{q.type}</Badge>
                  <Badge variant={diffColor[q.difficulty as keyof typeof diffColor]}>{q.difficulty}</Badge>
                  {q.subject && <span className="text-xs text-gray-500">{q.subject.name}</span>}
                  <span className="text-xs text-gray-600">+{q.marks}M / -{q.negativeMarks}M</span>
                </div>
                <p className="text-sm text-gray-300 truncate">{q.content.replace(/\$[^$]+\$/g, "[math]").substring(0, 120)}</p>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <Link href={`/admin/questions/${q.id}/edit`} className="text-xs px-3 py-1.5 rounded-lg border border-indigo-700 text-indigo-400 hover:bg-indigo-900/20 transition-colors">Edit</Link>
                <button onClick={() => handleDelete(q.id)} className="text-xs px-3 py-1.5 rounded-lg border border-red-800 text-red-400 hover:bg-red-900/20 transition-colors">Del</button>
              </div>
            </div>
          ))}
          {questions.length === 0 && <div className="text-center py-16 text-gray-500">No questions found.</div>}
        </div>
      )}
      {Math.ceil(total / 20) > 1 && (
        <div className="flex gap-3 justify-center mt-4">
          <Button size="sm" variant="secondary" disabled={filter.page === 1} onClick={() => setFilter(f => ({ ...f, page: f.page - 1 }))}>← Prev</Button>
          <span className="text-sm text-gray-400 self-center">{filter.page}/{Math.ceil(total / 20)}</span>
          <Button size="sm" variant="secondary" disabled={filter.page >= Math.ceil(total / 20)} onClick={() => setFilter(f => ({ ...f, page: f.page + 1 }))}>Next →</Button>
        </div>
      )}
    </>
  );
}
