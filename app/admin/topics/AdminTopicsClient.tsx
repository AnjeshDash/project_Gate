"use client";
import { useState } from "react";
import { Button, Input, Textarea, Modal, Badge, Select, Label } from "@/components/ui";
import toast from "react-hot-toast";
import Link from "next/link";

export function AdminTopicsClient({ initialTopics, subjects }: { initialTopics: any[]; subjects: any[] }) {
  const [topics, setTopics] = useState(initialTopics);
  const [modal, setModal] = useState<{ open: boolean; editing?: any }>({ open: false });
  const [form, setForm] = useState({ name: "", slug: "", description: "", subjectId: "", order: 0, enabled: true });
  const [saving, setSaving] = useState(false);
  const [filterSubject, setFilterSubject] = useState("");

  const autoSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const openCreate = () => { setForm({ name: "", slug: "", description: "", subjectId: filterSubject, order: 0, enabled: true }); setModal({ open: true }); };
  const openEdit = (t: any) => { setForm({ name: t.name, slug: t.slug, description: t.description ?? "", subjectId: t.subjectId, order: t.order, enabled: t.enabled }); setModal({ open: true, editing: t }); };

  const handleSave = async () => {
    if (!form.subjectId) { toast.error("Select a subject"); return; }
    setSaving(true);
    const url = modal.editing ? `/api/topics/${modal.editing.id}` : "/api/topics";
    const method = modal.editing ? "PUT" : "POST";
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setSaving(false);
    if (!res.ok) { const e = await res.json(); toast.error(e.error ?? "Failed"); return; }
    toast.success(modal.editing ? "Updated!" : "Created!");
    setModal({ open: false });
    const ts = await fetch("/api/topics").then(r => r.json());
    // Refetch with includes
    window.location.reload();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this topic?")) return;
    await fetch(`/api/topics/${id}`, { method: "DELETE" });
    setTopics(t => t.filter(x => x.id !== id));
    toast.success("Deleted");
  };

  const filtered = filterSubject ? topics.filter(t => t.subjectId === filterSubject) : topics;

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1 text-sm text-gray-500"><Link href="/admin" className="hover:text-gray-300">Admin</Link> › <span className="text-white">Topics</span></div>
          <h1 className="text-2xl font-bold text-white">Manage Topics</h1>
        </div>
        <Button onClick={openCreate}>+ Add Topic</Button>
      </div>
      <div className="mb-4">
        <Select value={filterSubject} onChange={e => setFilterSubject(e.target.value)} className="max-w-xs">
          <option value="">All Subjects</option>
          {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      </div>
      <div className="space-y-2">
        {filtered.map(t => (
          <div key={t.id} className="bg-gray-900 border border-gray-700 rounded-xl px-5 py-4 flex items-center gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium text-white">{t.name}</span>
                <Badge variant={t.enabled ? "success" : "default"}>{t.enabled ? "Active" : "Off"}</Badge>
              </div>
              <div className="text-xs text-gray-500">{t.subject?.name} · {t._count?.tests ?? 0} tests · {t._count?.questions ?? 0} questions</div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => openEdit(t)} className="text-xs px-3 py-1.5 rounded-lg border border-indigo-700 text-indigo-400">Edit</button>
              <button onClick={() => handleDelete(t.id)} className="text-xs px-3 py-1.5 rounded-lg border border-red-800 text-red-400">Delete</button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <div className="text-center py-12 text-gray-500">No topics found.</div>}
      </div>
      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.editing ? "Edit Topic" : "Add Topic"}>
        <div className="space-y-4">
          <div><Label>Subject</Label><Select value={form.subjectId} onChange={e => setForm(f => ({ ...f, subjectId: e.target.value }))}><option value="">Select subject</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></div>
          <div><Label>Name</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value, slug: autoSlug(e.target.value) }))} /></div>
          <div><Label>Slug</Label><Input value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} /></div>
          <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} /></div>
          <div className="flex items-center gap-2"><input type="checkbox" checked={form.enabled} onChange={e => setForm(f => ({ ...f, enabled: e.target.checked }))} className="w-4 h-4" /><span className="text-sm text-gray-300">Enabled</span></div>
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setModal({ open: false })}>Cancel</Button>
            <Button className="flex-1" loading={saving} onClick={handleSave}>Save</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
