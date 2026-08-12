"use client";
import { useState } from "react";
import { Button, Badge, Modal, Input, Textarea, Select, Label } from "@/components/ui";
import Link from "next/link";
import toast from "react-hot-toast";

const diffColor = { EASY: "success", MEDIUM: "warning", HARD: "danger" } as const;
const autoSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString(36);

export function AdminTestsClient({ initialTests, subjects, topics }: { initialTests: any[]; subjects: any[]; topics: any[] }) {
  const [tests, setTests] = useState(initialTests);
  const [modal, setModal] = useState<{ open: boolean; editing?: any; addQ?: any }>({ open: false });
  const [form, setForm] = useState({ name: "", slug: "", description: "", instructions: "", subjectId: "", topicId: "", duration: 180, difficulty: "MEDIUM", isPublished: false, isFullTest: false });
  const [saving, setSaving] = useState(false);

  const filteredTopics = form.subjectId ? topics.filter(t => t.subjectId === form.subjectId) : topics;

  const openCreate = () => { setForm({ name: "", slug: "", description: "", instructions: "", subjectId: "", topicId: "", duration: 180, difficulty: "MEDIUM", isPublished: false, isFullTest: false }); setModal({ open: true }); };
  const openEdit = (t: any) => { setForm({ name: t.name, slug: t.slug, description: t.description ?? "", instructions: t.instructions ?? "", subjectId: t.subjectId ?? "", topicId: t.topicId ?? "", duration: t.duration, difficulty: t.difficulty, isPublished: t.isPublished, isFullTest: t.isFullTest }); setModal({ open: true, editing: t }); };

  const handleSave = async () => {
    setSaving(true);
    const url = modal.editing ? `/api/tests/${modal.editing.id}` : "/api/tests";
    const method = modal.editing ? "PUT" : "POST";
    const payload = { ...form, subjectId: form.subjectId || null, topicId: form.topicId || null, slug: form.slug || autoSlug(form.name) };
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    setSaving(false);
    if (!res.ok) { const e = await res.json(); toast.error(e.error ?? "Failed"); return; }
    toast.success(modal.editing ? "Updated!" : "Created!");
    setModal({ open: false });
    const updated = await fetch("/api/tests").then(r => r.json());
    setTests(updated);
  };

  const togglePublish = async (t: any) => {
    await fetch(`/api/tests/${t.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isPublished: !t.isPublished }) });
    setTests(prev => prev.map(x => x.id === t.id ? { ...x, isPublished: !x.isPublished } : x));
    toast.success(t.isPublished ? "Unpublished" : "Published!");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this test?")) return;
    await fetch(`/api/tests/${id}`, { method: "DELETE" });
    setTests(prev => prev.filter(t => t.id !== id));
    toast.success("Deleted");
  };

  const handleDuplicate = async (id: string) => {
    const res = await fetch(`/api/tests/${id}/duplicate`, { method: "POST" });
    if (!res.ok) { toast.error("Duplicate failed"); return; }
    const updated = await fetch("/api/tests").then(r => r.json());
    setTests(updated);
    toast.success("Duplicated!");
  };

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1 text-sm text-gray-500"><Link href="/admin" className="hover:text-gray-300">Admin</Link> › <span className="text-white">Tests</span></div>
          <h1 className="text-2xl font-bold text-white">Manage Tests</h1>
        </div>
        <Button onClick={openCreate}>+ New Test</Button>
      </div>

      <div className="space-y-3">
        {tests.map(t => (
          <div key={t.id} className="bg-gray-900 border border-gray-700 rounded-xl px-5 py-4 flex items-start gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="font-semibold text-white">{t.name}</span>
                <Badge variant={t.isPublished ? "success" : "default"}>{t.isPublished ? "Published" : "Draft"}</Badge>
                <Badge variant={diffColor[t.difficulty as keyof typeof diffColor]}>{t.difficulty}</Badge>
                {t.isFullTest && <Badge variant="warning">Full Test</Badge>}
              </div>
              <div className="text-xs text-gray-500 flex gap-3">
                {t.subject && <span>{t.subject.name}</span>}
                {t.topic && <span>→ {t.topic.name}</span>}
                <span>{t._count.testQuestions}Q · {t.duration}min · {t._count.attempts} attempts</span>
              </div>
            </div>
            <div className="flex gap-1.5 flex-wrap justify-end">
              <Link href={`/admin/tests/${t.id}/questions`} className="text-xs px-2.5 py-1.5 rounded-lg border border-gray-600 text-gray-300 hover:border-gray-400 whitespace-nowrap">Manage Q</Link>
              <button onClick={() => togglePublish(t)} className={`text-xs px-2.5 py-1.5 rounded-lg border transition-colors whitespace-nowrap ${t.isPublished ? "border-amber-700 text-amber-400" : "border-emerald-700 text-emerald-400"}`}>{t.isPublished ? "Unpublish" : "Publish"}</button>
              <button onClick={() => openEdit(t)} className="text-xs px-2.5 py-1.5 rounded-lg border border-indigo-700 text-indigo-400">Edit</button>
              <button onClick={() => handleDelete(t.id)} className="text-xs px-2.5 py-1.5 rounded-lg border border-red-800 text-red-400">Del</button>
            </div>
          </div>
        ))}
        {tests.length === 0 && <div className="text-center py-16 text-gray-500">No tests yet.</div>}
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.editing ? "Edit Test" : "New Test"}>
        <div className="space-y-4">
          <div><Label>Name</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
          <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Subject</Label>
              <Select value={form.subjectId} onChange={e => setForm(f => ({ ...f, subjectId: e.target.value, topicId: "" }))}>
                <option value="">None</option>
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Topic</Label>
              <Select value={form.topicId} onChange={e => setForm(f => ({ ...f, topicId: e.target.value }))}>
                <option value="">None</option>
                {filteredTopics.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </div>
            <div><Label>Duration (min)</Label><Input type="number" value={form.duration} onChange={e => setForm(f => ({ ...f, duration: parseInt(e.target.value) }))} /></div>
            <div><Label>Difficulty</Label><Select value={form.difficulty} onChange={e => setForm(f => ({ ...f, difficulty: e.target.value }))}>
              <option value="EASY">Easy</option><option value="MEDIUM">Medium</option><option value="HARD">Hard</option>
            </Select></div>
          </div>
          <div><Label>Instructions</Label><Textarea value={form.instructions} onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))} rows={3} placeholder="Test instructions..." /></div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm text-gray-300"><input type="checkbox" checked={form.isPublished} onChange={e => setForm(f => ({ ...f, isPublished: e.target.checked }))} className="w-4 h-4" />Published</label>
            <label className="flex items-center gap-2 text-sm text-gray-300"><input type="checkbox" checked={form.isFullTest} onChange={e => setForm(f => ({ ...f, isFullTest: e.target.checked }))} className="w-4 h-4" />Full Subject Test</label>
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setModal({ open: false })}>Cancel</Button>
            <Button className="flex-1" loading={saving} onClick={handleSave}>Save</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
