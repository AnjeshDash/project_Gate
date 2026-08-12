"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Textarea, Select, Label, Badge } from "@/components/ui";
import { QuestionRenderer } from "@/components/question/QuestionRenderer";
import toast from "react-hot-toast";
import Link from "next/link";

const LABELS = ["A", "B", "C", "D", "E"];

interface Option { id?: string; label: string; content: string; isCorrect: boolean; order: number; }

export function QuestionEditor({ subjects, topics, question }: { subjects: any[]; topics: any[]; question?: any }) {
  const router = useRouter();
  const isEdit = !!question;

  const [type, setType] = useState<"MCQ" | "MSQ" | "NAT">(question?.type ?? "MCQ");
  const [content, setContent] = useState(question?.content ?? "");
  const [svgDiagram, setSvgDiagram] = useState(question?.svgDiagram ?? "");
  const [subjectId, setSubjectId] = useState(question?.subjectId ?? "");
  const [topicId, setTopicId] = useState(question?.topicId ?? "");
  const [difficulty, setDifficulty] = useState(question?.difficulty ?? "MEDIUM");
  const [marks, setMarks] = useState(question?.marks ?? 1);
  const [negativeMarks, setNegativeMarks] = useState(question?.negativeMarks ?? 0.333333);
  const [explanation, setExplanation] = useState(question?.explanation ?? "");
  const [tags, setTags] = useState((question?.tags ?? []).join(", "));
  const [options, setOptions] = useState<Option[]>(
    question?.options?.length
      ? question.options.map((o: any) => ({ ...o }))
      : LABELS.slice(0, 4).map((l, i) => ({ label: l, content: "", isCorrect: false, order: i }))
  );
  const [mcqCorrect, setMcqCorrect] = useState(question?.options?.findIndex((o: any) => o.isCorrect) ?? 0);
  const [msqCorrect, setMsqCorrect] = useState<number[]>(question?.options?.reduce((a: number[], o: any, i: number) => o.isCorrect ? [...a, i] : a, []) ?? []);
  const [natExact, setNatExact] = useState(question?.natAnswer?.exactValue?.toString() ?? "");
  const [natMin, setNatMin] = useState(question?.natAnswer?.minValue?.toString() ?? "");
  const [natMax, setNatMax] = useState(question?.natAnswer?.maxValue?.toString() ?? "");
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);

  const filteredTopics = subjectId ? topics.filter(t => t.subjectId === subjectId) : topics;

  const updateOption = (i: number, field: keyof Option, val: string) => {
    setOptions(prev => prev.map((o, idx) => idx === i ? { ...o, [field]: val } : o));
  };

  const addOption = () => {
    if (options.length >= 5) return;
    setOptions(prev => [...prev, { label: LABELS[prev.length], content: "", isCorrect: false, order: prev.length }]);
  };

  const removeOption = (i: number) => {
    setOptions(prev => prev.filter((_, idx) => idx !== i).map((o, idx) => ({ ...o, label: LABELS[idx], order: idx })));
  };

  const handleSave = async () => {
    if (!content.trim()) { toast.error("Question content is required"); return; }
    setSaving(true);
    const payload = {
      type, content, svgDiagram: svgDiagram || null, subjectId: subjectId || null, topicId: topicId || null,
      difficulty, marks: Number(marks), negativeMarks: Number(negativeMarks),
      explanation: explanation || null, tags: tags.split(",").map(t => t.trim()).filter(Boolean),
      options: type !== "NAT" ? options : [],
      mcqCorrectOptionIndex: type === "MCQ" ? mcqCorrect : undefined,
      msqCorrectOptionIndices: type === "MSQ" ? msqCorrect : undefined,
      natAnswer: type === "NAT" ? {
        exactValue: natExact ? parseFloat(natExact) : null,
        minValue: natMin ? parseFloat(natMin) : null,
        maxValue: natMax ? parseFloat(natMax) : null,
        decimalPlaces: 2,
      } : null,
    };
    const url = isEdit ? `/api/questions/${question.id}` : "/api/questions";
    const method = isEdit ? "PUT" : "POST";
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    setSaving(false);
    if (!res.ok) { const e = await res.json(); toast.error(e.error ?? "Failed to save"); return; }
    toast.success(isEdit ? "Question updated!" : "Question created!");
    router.push("/admin/questions");
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-1 text-sm text-gray-500">
        <Link href="/admin" className="hover:text-gray-300">Admin</Link> ›
        <Link href="/admin/questions" className="hover:text-gray-300">Questions</Link> ›
        <span className="text-white">{isEdit ? "Edit" : "New Question"}</span>
      </div>
      <div className="flex items-center justify-between mb-6 mt-2">
        <h1 className="text-2xl font-bold text-white">{isEdit ? "Edit Question" : "New Question"}</h1>
        <div className="flex gap-2">
          <button onClick={() => setPreview(v => !v)} className={`text-sm px-4 py-2 rounded-lg border transition-colors ${preview ? "border-indigo-500 text-indigo-400 bg-indigo-900/20" : "border-gray-600 text-gray-300"}`}>
            {preview ? "Edit" : "Preview"}
          </button>
          <Button loading={saving} onClick={handleSave}>{isEdit ? "Update" : "Create"} Question</Button>
        </div>
      </div>

      {preview ? (
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-6">
          <div className="flex gap-2 mb-4"><Badge variant="info">{type}</Badge><Badge variant={difficulty === "EASY" ? "success" : difficulty === "HARD" ? "danger" : "warning"}>{difficulty}</Badge></div>
          {svgDiagram && <div className="mb-4" dangerouslySetInnerHTML={{ __html: svgDiagram }} />}
          <QuestionRenderer content={content} className="text-base mb-6" />
          {type !== "NAT" && options.map((opt, i) => (
            <div key={i} className={`flex items-center gap-2 p-3 rounded-lg mb-2 border ${(type === "MCQ" ? mcqCorrect === i : msqCorrect.includes(i)) ? "border-emerald-600 bg-emerald-900/20" : "border-gray-700"}`}>
              <span className="w-6 h-6 rounded-full border border-gray-600 flex items-center justify-center text-xs font-medium text-gray-400">{opt.label}</span>
              <QuestionRenderer content={opt.content} className="text-sm" />
            </div>
          ))}
          {type === "NAT" && <div className="text-sm text-gray-400">NAT Answer: <span className="text-emerald-400">{natExact || `[${natMin}, ${natMax}]`}</span></div>}
          {explanation && (
            <div className="mt-4 p-3 bg-gray-800 rounded-lg border-l-2 border-indigo-500">
              <div className="text-xs text-indigo-400 mb-1">Explanation</div>
              <QuestionRenderer content={explanation} className="text-sm text-gray-300" />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Type & Meta */}
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">Question Type & Details</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <Label>Type</Label>
                <Select value={type} onChange={e => setType(e.target.value as any)}>
                  <option value="MCQ">MCQ</option><option value="MSQ">MSQ</option><option value="NAT">NAT</option>
                </Select>
              </div>
              <div>
                <Label>Difficulty</Label>
                <Select value={difficulty} onChange={e => setDifficulty(e.target.value)}>
                  <option value="EASY">Easy</option><option value="MEDIUM">Medium</option><option value="HARD">Hard</option>
                </Select>
              </div>
              <div>
                <Label>Marks (+)</Label>
                <Input type="number" step="0.5" min="0" value={marks} onChange={e => setMarks(e.target.value)} />
              </div>
              <div>
                <Label>Neg. Marks</Label>
                <Input type="number" step="0.001" min="0" value={negativeMarks} onChange={e => setNegativeMarks(e.target.value)} />
              </div>
              <div>
                <Label>Subject</Label>
                <Select value={subjectId} onChange={e => { setSubjectId(e.target.value); setTopicId(""); }}>
                  <option value="">None</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </div>
              <div>
                <Label>Topic</Label>
                <Select value={topicId} onChange={e => setTopicId(e.target.value)}>
                  <option value="">None</option>
                  {filteredTopics.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Select>
              </div>
              <div className="md:col-span-2">
                <Label>Tags (comma separated)</Label>
                <Input value={tags} onChange={e => setTags(e.target.value)} placeholder="sorting, recursion, os" />
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">Question Content</h2>
            <p className="text-xs text-gray-500 mb-2">Supports LaTeX: use <code className="text-indigo-400">$x^2$</code> for inline math, <code className="text-indigo-400">$$E=mc^2$$</code> for display. Markdown code blocks supported.</p>
            <Textarea value={content} onChange={e => setContent(e.target.value)} rows={6} placeholder="Enter your question here. Use $...$ for inline LaTeX and $$...$$ for display math." />
            <div className="mt-3">
              <Label>SVG Diagram (optional)</Label>
              <Textarea value={svgDiagram} onChange={e => setSvgDiagram(e.target.value)} rows={3} placeholder="<svg viewBox='0 0 200 100' xmlns='http://www.w3.org/2000/svg'>...</svg>" />
            </div>
          </div>

          {/* Options (MCQ/MSQ) */}
          {type !== "NAT" && (
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">Options & Answers</h2>
                {type === "MSQ" && <span className="text-xs text-amber-400">Select all correct answers</span>}
              </div>
              <div className="space-y-3">
                {options.map((opt, i) => (
                  <div key={i} className="flex items-start gap-3">
                    {type === "MCQ" ? (
                      <input type="radio" name="correct" checked={mcqCorrect === i} onChange={() => setMcqCorrect(i)} className="mt-3 w-4 h-4 text-indigo-600" />
                    ) : (
                      <input type="checkbox" checked={msqCorrect.includes(i)} onChange={e => setMsqCorrect(prev => e.target.checked ? [...prev, i] : prev.filter(x => x !== i))} className="mt-3 w-4 h-4 text-indigo-600" />
                    )}
                    <span className="text-gray-400 font-medium mt-2.5 w-5 text-sm">{opt.label}.</span>
                    <Input value={opt.content} onChange={e => updateOption(i, "content", e.target.value)} placeholder={`Option ${opt.label} — LaTeX supported`} className="flex-1" />
                    {options.length > 2 && <button onClick={() => removeOption(i)} className="mt-2 text-gray-600 hover:text-red-400 transition-colors">×</button>}
                  </div>
                ))}
              </div>
              {options.length < 5 && <button onClick={addOption} className="mt-3 text-sm text-indigo-400 hover:text-indigo-300">+ Add option</button>}
            </div>
          )}

          {/* NAT Answer */}
          {type === "NAT" && (
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">NAT Answer</h2>
              <div className="grid grid-cols-3 gap-4">
                <div><Label>Exact value</Label><Input type="number" step="any" value={natExact} onChange={e => setNatExact(e.target.value)} placeholder="e.g. 42" /></div>
                <div><Label>Min value</Label><Input type="number" step="any" value={natMin} onChange={e => setNatMin(e.target.value)} placeholder="e.g. 41.5" /></div>
                <div><Label>Max value</Label><Input type="number" step="any" value={natMax} onChange={e => setNatMax(e.target.value)} placeholder="e.g. 42.5" /></div>
              </div>
              <p className="text-xs text-gray-500 mt-2">Set either an exact value OR a range (min/max). No negative marking.</p>
            </div>
          )}

          {/* Explanation */}
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">Explanation (optional)</h2>
            <Textarea value={explanation} onChange={e => setExplanation(e.target.value)} rows={4} placeholder="Explain why the answer is correct. LaTeX supported." />
          </div>
        </div>
      )}
    </div>
  );
}
