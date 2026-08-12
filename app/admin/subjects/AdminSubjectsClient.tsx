"use client";
import { useState } from "react";
import { Button, Input, Textarea, Modal, Badge } from "@/components/ui";
import toast from "react-hot-toast";
import Link from "next/link";

export function AdminSubjectsClient({ initialSubjects }: { initialSubjects: any[] }) {
  const [subjects, setSubjects] = useState(initialSubjects);
  const [modal, setModal] = useState<{ open: boolean; editing?: any }>({ open: false });
  const [form, setForm] = useState({ name: "", slug: "", description: "", order: 0, enabled: true });
  const [saving, setSaving] = useState(false);

  const openCreate = () => { setForm({ name: "", slug: "", description: "", order: subjects.length, enabled: true }); setModal({ open: true }); };
  const openEdit = (s: any) => { setForm({ name: s.name, slug: s.slug, description: s.description ?? "", order: s.order, enabled: s.enabled }); setModal({ open: true, editing: s }); };

  const autoSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const handleSave = async () => {
    setSaving(true);
    const url = modal.editing ? `/api/subjects/${modal.editing.id}` : "/api/subjects";
    const method = modal.editing ? "PUT" : "POST";
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setSaving(false);
    if (!res.ok) { const e = await res.json(); toast.error(e.error ?? "Failed"); return; }
    toast.success(modal.editing ? "Updated!" : "Created!");
    setModal({ open: false });
    const updated = await fetch("/api/subjects").then(r => r.json());
    setSubjects(updated);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this subject? All topics and tests will be deleted.")) return;
    await fetch(`/api/subjects/${id}`, { method: "DELETE" });
    toast.success("Deleted");
    setSubjects(s => s.filter(sub => sub.id !== id));
  };

  const toggleEnabled = async (s: any) => {
    await fetch(`/api/subjects/${s.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: !s.enabled }) });
    setSubjects(prev => prev.map(sub => sub.id === s.id ? { ...sub, enabled: !sub.enabled } : sub));
  };

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/admin" className="text-sm text-gray-500 hover:text-gray-300">Admin</Link>
            <span className="text-gray-600">›</span>
            <span className="text-sm text-white">Subjects</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Manage Subjects</h1>
        </div>
        <Button onClick={openCreate}>+ Add Subject</Button>
      </div>

      <div className="space-y-3">
        {subjects.map(s => (
          <div key={s.id} className="bg-gray-900 border border-gray-700 rounded-xl px-5 py-4 flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-semibold text-white">{s.name}</span>
                <Badge variant={s.enabled ? "success" : "default"}>{s.enabled ? "Active" : "Disabled"}</Badge>
              </div>
              <div className="text-xs text-gray-500">/{s.slug} · {s._count?.topics ?? 0} topics · {s._count?.tests ?? 0} tests</div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => toggleEnabled(s)} className="text-xs px-3 py-1.5 rounded-lg border border-gray-600 text-gray-400 hover:border-gray-400 transition-colors">{s.enabled ? "Disable" : "Enable"}</button>
              <button onClick={() => openEdit(s)} className="text-xs px-3 py-1.5 rounded-lg border border-indigo-600 text-indigo-400 hover:bg-indigo-900/20 transition-colors">Edit</button>
              <button onClick={() => handleDelete(s.id)} className="text-xs px-3 py-1.5 rounded-lg border border-red-700 text-red-400 hover:bg-red-900/20 transition-colors">Delete</button>
            </div>
          </div>
        ))}
        {subjects.length === 0 && <div className="text-center py-12 text-gray-500">No subjects yet.</div>}
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.editing ? "Edit Subject" : "Add Subject"}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Name</label>
            <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value, slug: autoSlug(e.target.value) }))} placeholder="e.g. Operating Systems" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Slug</label>
            <Input value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} placeholder="e.g. operating-systems" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Description</label>
            <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="enabled" checked={form.enabled} onChange={e => setForm(f => ({ ...f, enabled: e.target.checked }))} className="w-4 h-4 rounded" />
            <label htmlFor="enabled" className="text-sm text-gray-300">Enabled</label>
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
