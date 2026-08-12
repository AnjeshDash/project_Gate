"use client";
import { useState, useEffect, useCallback } from "react";
import { QuestionRenderer, OptionRenderer } from "@/components/question/QuestionRenderer";
import { Button, Badge, Input, Select, Spinner } from "@/components/ui";
import toast from "react-hot-toast";

const diffColor = { EASY: "success", MEDIUM: "warning", HARD: "danger" } as const;

interface Props {
  subjects: { id: string; name: string }[];
  topics: { id: string; name: string; subjectId: string }[];
}

export function QuestionBankClient({ subjects, topics }: Props) {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ search: "", subjectId: "", topicId: "", difficulty: "", type: "", page: 1 });
  const [total, setTotal] = useState(0);
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
  const [view, setView] = useState<"all" | "bookmarked" | "wrong">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredTopics = filter.subjectId ? topics.filter(t => t.subjectId === filter.subjectId) : topics;

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    try {
      if (view === "bookmarked") {
        const res = await fetch("/api/bookmarks");
        const data = await res.json();
        setQuestions(data.map((b: any) => b.question));
        setTotal(data.length);
      } else if (view === "wrong") {
        const res = await fetch("/api/questions?wrong=true");
        const data = await res.json();
        setQuestions(data.data ?? []);
        setTotal(data.total ?? 0);
      } else {
        const params = new URLSearchParams();
        if (filter.search) params.set("search", filter.search);
        if (filter.subjectId) params.set("subjectId", filter.subjectId);
        if (filter.topicId) params.set("topicId", filter.topicId);
        if (filter.difficulty) params.set("difficulty", filter.difficulty);
        if (filter.type) params.set("type", filter.type);
        params.set("page", filter.page.toString());
        const res = await fetch(`/api/questions?${params}`);
        const data = await res.json();
        setQuestions(data.data ?? []);
        setTotal(data.total ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [filter, view]);

  useEffect(() => { fetchQuestions(); }, [fetchQuestions]);

  // Load bookmarks
  useEffect(() => {
    fetch("/api/bookmarks").then(r => r.json()).then((data: any[]) => {
      setBookmarks(new Set(data.map((b: any) => b.questionId ?? b.question?.id)));
    });
  }, []);

  const toggleBookmark = async (qId: string) => {
    const res = await fetch("/api/bookmarks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ questionId: qId }) });
    const data = await res.json();
    setBookmarks(prev => { const n = new Set(prev); data.bookmarked ? n.add(qId) : n.delete(qId); return n; });
    toast.success(data.bookmarked ? "Bookmarked!" : "Removed bookmark");
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Question Bank</h1>
          <p className="text-gray-400 text-sm mt-1">{total} questions found</p>
        </div>
        <div className="flex gap-2">
          {(["all", "bookmarked", "wrong"] as const).map(v => (
            <button key={v} onClick={() => setView(v)} className={`text-sm px-3 py-1.5 rounded-lg capitalize transition-colors ${view === v ? "bg-indigo-600 text-white" : "bg-gray-800 text-gray-400 hover:text-white"}`}>{v === "all" ? "All" : v === "bookmarked" ? "⭐ Saved" : "✗ Wrong"}</button>
          ))}
        </div>
      </div>

      {/* Filters */}
      {view === "all" && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6 bg-gray-900 border border-gray-700 rounded-xl p-4">
          <div className="md:col-span-2">
            <Input placeholder="Search questions..." value={filter.search} onChange={e => setFilter(f => ({ ...f, search: e.target.value, page: 1 }))} />
          </div>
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
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : questions.length === 0 ? (
        <div className="text-center py-16 bg-gray-900 border border-gray-700 rounded-xl">
          <p className="text-gray-400">No questions found.</p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {questions.map((q, i) => (
              <div key={q.id} className="bg-gray-900 border border-gray-700 rounded-xl overflow-hidden">
                <div className="px-5 py-4 flex items-start gap-4 cursor-pointer" onClick={() => setExpandedId(expandedId === q.id ? null : q.id)}>
                  <span className="text-gray-600 text-sm font-mono flex-shrink-0 mt-0.5">{((filter.page - 1) * 20) + i + 1}.</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <Badge variant={q.type === "MCQ" ? "info" : q.type === "MSQ" ? "warning" : "default"}>{q.type}</Badge>
                      <Badge variant={diffColor[q.difficulty as keyof typeof diffColor]}>{q.difficulty}</Badge>
                      {q.subject && <span className="text-xs text-gray-500">{q.subject.name}</span>}
                      {q.topic && <span className="text-xs text-gray-500">→ {q.topic.name}</span>}
                      <span className="text-xs text-gray-600">{q.marks}M</span>
                    </div>
                    <QuestionRenderer content={q.content.substring(0, 200) + (q.content.length > 200 ? "..." : "")} className="text-sm" />
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={e => { e.stopPropagation(); toggleBookmark(q.id); }} className={`p-1.5 rounded-lg transition-colors ${bookmarks.has(q.id) ? "text-amber-400" : "text-gray-600 hover:text-amber-400"}`}>
                      <svg className="w-4 h-4" fill={bookmarks.has(q.id) ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"/></svg>
                    </button>
                    <svg className={`w-4 h-4 text-gray-500 transition-transform ${expandedId === q.id ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/></svg>
                  </div>
                </div>
                {expandedId === q.id && (
                  <div className="px-5 pb-5 border-t border-gray-800">
                    <QuestionRenderer content={q.content} className="text-sm mt-4 mb-4" />
                    {q.type !== "NAT" && q.options?.map((opt: any) => (
                      <div key={opt.id} className={`flex items-center gap-2 text-sm py-2 px-3 rounded-lg mb-1 ${opt.isCorrect ? "bg-emerald-900/20 text-emerald-300 border border-emerald-800/50" : "text-gray-400"}`}>
                        <span className="font-medium w-5">{opt.label}.</span>
                        <OptionRenderer content={opt.content} />
                        {opt.isCorrect && <span className="ml-auto text-emerald-400 text-xs">✓ Correct</span>}
                      </div>
                    ))}
                    {q.type === "NAT" && q.natAnswer && (
                      <div className="text-sm text-gray-400">Correct answer: <span className="text-emerald-400 font-mono">{q.natAnswer.exactValue ?? `[${q.natAnswer.minValue}, ${q.natAnswer.maxValue}]`}</span></div>
                    )}
                    {q.explanation && (
                      <div className="mt-4 p-3 bg-gray-800 rounded-lg border-l-2 border-indigo-500">
                        <div className="text-xs text-indigo-400 mb-1 font-medium">Explanation</div>
                        <QuestionRenderer content={q.explanation} className="text-sm text-gray-300" />
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-6">
              <Button size="sm" variant="secondary" disabled={filter.page === 1} onClick={() => setFilter(f => ({ ...f, page: f.page - 1 }))}>← Prev</Button>
              <span className="text-sm text-gray-400">{filter.page} of {totalPages}</span>
              <Button size="sm" variant="secondary" disabled={filter.page === totalPages} onClick={() => setFilter(f => ({ ...f, page: f.page + 1 }))}>Next →</Button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
