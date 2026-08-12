import { requireAdmin } from "@/lib/auth/session";
import { Navbar } from "@/components/dashboard/Navbar";
import { AdminSubjectsClient } from "./AdminSubjectsClient";
import { getAllSubjects } from "@/lib/db/subjects";

export default async function AdminSubjectsPage() {
  await requireAdmin();
  const subjects = await getAllSubjects();
  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-8">
        <AdminSubjectsClient initialSubjects={subjects as any} />
      </main>
    </div>
  );
}
