import { requireAuth } from "@/lib/auth/session";
import { getAttemptResult } from "@/lib/db/attempts";
import { Navbar } from "@/components/dashboard/Navbar";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui";
import { QuestionRenderer, OptionRenderer } from "@/components/question/QuestionRenderer";

export default async function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAuth();
  const { id } = await params;
  const attempt = await getAttemptResult(id);
  if (!attempt) notFound();

  const answers = attempt.answers;
  const tqs = (attempt.test as any).testQuestions ?? [];

  let correct = 0, wrong = 0, unattempted = 0;
  for (const a of answers) {
    if (a.isCorrect === null || a.isCorrect === undefined) unattempted++;
    else if (a.isCorrect) correct++;
    else wrong++;
  }
  const total = tqs.length;
  const attempted = correct + wrong;
  const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
  const timeMin = Math.floor((attempt.timeSpent ?? 0) / 60);
  const timeSec = (attempt.timeSpent ?? 0) % 60;
  const avgTime = attempted > 0 ? Math.round((attempt.timeSpent ?? 0) / total) : 0;

  const answerMap: Record<string, typeof answers[0]> = {};
  for (const a of answers) answerMap[a.questionId] = a;

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/dashboard" className="text-sm text-gray-500 hover:text-gray-300 inline-flex items-center gap-1 mb-3">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
            Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-white">{attempt.test.name}</h1>
          <p className="text-gray-400 text-sm mt-1">Result Analysis</p>
        </div>

        {/* Score card */}
        <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="text-5xl font-bold text-white">{(attempt.score ?? 0).toFixed(2)}</div>
              <div className="text-gray-400 mt-1">out of {attempt.maxScore} marks</div>
            </div>
            <div className={`w-20 h-20 rounded-full border-4 flex items-center justify-center text-xl font-bold ${accuracy >= 70 ? "border-emerald-500 text-emerald-400" : accuracy >= 40 ? "border-amber-500 text-amber-400" : "border-red-500 text-red-400"}`}>
              {accuracy}%
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { label: "Correct", value: correct, color: "emerald" },
              { label: "Wrong", value: wrong, color: "red" },
              { label: "Unattempted", value: unattempted, color: "gray" },
              { label: "Time Spent", value: `${timeMin}m ${timeSec}s`, color: "blue" },
              { label: "Avg/Question", value: `${avgTime}s`, color: "purple" },
            ].map(({ label, value, color }) => (
              <div key={label} className={`text-center p-3 rounded-xl bg-${color}-900/20 border border-${color}-800/40`}>
                <div className={`text-xl font-bold text-${color}-400`}>{value}</div>
                <div className="text-xs text-gray-500 mt-0.5">{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Question wise analysis */}
        <h2 className="text-lg font-semibold text-white mb-4">Question-wise Analysis</h2>
        <div className="space-y-4">
          {tqs.map((tq: any, i: number) => {
            const q = tq.question;
            const ans = answerMap[q.id];
            const isCorrect = ans?.isCorrect;
            const marks = ans?.marksAwarded ?? 0;
            return (
              <div key={q.id} className={`bg-gray-900 border rounded-xl overflow-hidden ${isCorrect ? "border-emerald-800/50" : isCorrect === false ? "border-red-800/50" : "border-gray-700"}`}>
                <div className="px-5 py-3 border-b border-gray-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-gray-400">Q{i + 1}</span>
                    <Badge variant={q.type === "MCQ" ? "info" : q.type === "MSQ" ? "warning" : "default"}>{q.type}</Badge>
                    <Badge variant={isCorrect ? "success" : isCorrect === false ? "danger" : "default"}>
                      {isCorrect ? "Correct" : isCorrect === false ? "Wrong" : "Unattempted"}
                    </Badge>
                  </div>
                  <span className={`font-bold text-sm ${marks > 0 ? "text-emerald-400" : marks < 0 ? "text-red-400" : "text-gray-500"}`}>
                    {marks > 0 ? "+" : ""}{marks.toFixed(2)} marks
                  </span>
                </div>
                <div className="px-5 py-4">
                  <QuestionRenderer content={q.content} className="text-sm mb-4" />
                  {q.type !== "NAT" && q.options.map((opt: any) => {
                    const userSelected = ans?.selectedOptionId === opt.id || (ans?.selectedOptions ?? []).includes(opt.id);
                    return (
                      <div key={opt.id} className={`flex items-center gap-2 text-sm py-1.5 px-3 rounded-lg mb-1 ${opt.isCorrect ? "bg-emerald-900/20 text-emerald-300" : userSelected ? "bg-red-900/20 text-red-300" : "text-gray-400"}`}>
                        <span className="font-medium w-5">{opt.label}.</span>
                        <OptionRenderer content={opt.content} />
                        {opt.isCorrect && <span className="ml-auto text-emerald-400">✓ Correct</span>}
                        {!opt.isCorrect && userSelected && <span className="ml-auto text-red-400">✗ Your answer</span>}
                      </div>
                    );
                  })}
                  {q.type === "NAT" && (
                    <div className="space-y-1 text-sm">
                      <div className="text-gray-400">Your answer: <span className="text-white font-mono">{ans?.natValue ?? "Not attempted"}</span></div>
                      {q.natAnswer && <div className="text-gray-400">Correct: <span className="text-emerald-400 font-mono">{q.natAnswer.exactValue ?? `[${q.natAnswer.minValue}, ${q.natAnswer.maxValue}]`}</span></div>}
                    </div>
                  )}
                  {q.explanation && (
                    <div className="mt-4 p-3 bg-gray-800 rounded-lg border-l-2 border-indigo-500">
                      <div className="text-xs text-indigo-400 font-medium mb-1">Explanation</div>
                      <QuestionRenderer content={q.explanation} className="text-sm text-gray-300" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
