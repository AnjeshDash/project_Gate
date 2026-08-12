"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { QuestionRenderer, OptionRenderer } from "@/components/question/QuestionRenderer";
import { Calculator } from "@/components/calculator/Calculator";
import { cn, Button, Badge } from "@/components/ui";
import type { TestWithQuestions, AttemptAnswer } from "@/types";

type QuestionStatus = "not-visited" | "visited" | "answered" | "marked" | "answered-marked";

interface TestEngineProps {
  test: TestWithQuestions;
  attemptId: string;
  mode: "EXAM" | "PRACTICE" | "REVISION";
  initialAnswers?: Record<string, AttemptAnswer>;
  onSubmit: (answers: Record<string, AttemptAnswer>, timeSpent: number) => Promise<void>;
}

export function TestEngine({ test, attemptId, mode, initialAnswers = {}, onSubmit }: TestEngineProps) {
  const [answers, setAnswers] = useState<Record<string, AttemptAnswer>>(initialAnswers);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(test.duration * 60);
  const [showCalc, setShowCalc] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [lastResult, setLastResult] = useState<{ isCorrect: boolean | null; explanation?: string | null } | null>(null);
  const [natInput, setNatInput] = useState("");
  const questionStartTime = useRef(Date.now());
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const questions = test.testQuestions.map(tq => ({ ...tq.question, marks: tq.marks ?? tq.question.marks, negativeMarks: tq.negMarks ?? tq.question.negativeMarks }));
  const currentQ = questions[currentIndex];

  // Mark current question as visited
  useEffect(() => {
    if (!currentQ) return;
    questionStartTime.current = Date.now();
    setAnswers(prev => ({
      ...prev,
      [currentQ.id]: { ...(prev[currentQ.id] ?? {}), isVisited: true, questionId: currentQ.id },
    }));
    // Reset NAT input for current question
    const ans = answers[currentQ.id];
    setNatInput(ans?.natValue?.toString() ?? "");
    setShowResult(false);
    setLastResult(null);
  }, [currentIndex, currentQ?.id]);

  // Countdown timer
  useEffect(() => {
    if (mode !== "EXAM") return;
    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [mode]);

  const getTimeSpentOnQuestion = () => Math.round((Date.now() - questionStartTime.current) / 1000);

  const updateAnswer = useCallback((questionId: string, update: Partial<AttemptAnswer>) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: { ...(prev[questionId] ?? { questionId }), ...update },
    }));
    // Auto-save
    if (attemptId) {
      fetch("/api/attempts/save-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId, questionId, ...update }),
      }).catch(() => {});
    }
  }, [attemptId]);

  const handleSelectOption = (optionId: string) => {
    if (!currentQ) return;
    if (currentQ.type === "MCQ") {
      updateAnswer(currentQ.id, { selectedOptionId: optionId, timeSpent: getTimeSpentOnQuestion() });
    } else if (currentQ.type === "MSQ") {
      const prev = answers[currentQ.id]?.selectedOptions ?? [];
      const next = prev.includes(optionId) ? prev.filter(id => id !== optionId) : [...prev, optionId];
      updateAnswer(currentQ.id, { selectedOptions: next, timeSpent: getTimeSpentOnQuestion() });
    }
  };

  const handleNATInput = (val: string) => {
    setNatInput(val);
    const num = parseFloat(val);
    if (!isNaN(num)) {
      updateAnswer(currentQ.id, { natValue: num, timeSpent: getTimeSpentOnQuestion() });
    }
  };

  const handleClearAnswer = () => {
    if (!currentQ) return;
    setNatInput("");
    setAnswers(prev => {
      const updated = { ...prev };
      if (updated[currentQ.id]) {
        updated[currentQ.id] = { ...updated[currentQ.id], selectedOptionId: undefined, selectedOptions: [], natValue: undefined };
      }
      return updated;
    });
    setShowResult(false);
  };

  const handleMarkReview = () => {
    if (!currentQ) return;
    updateAnswer(currentQ.id, { isMarkedReview: !(answers[currentQ.id]?.isMarkedReview) });
  };

  const handleCheckAnswer = () => {
    if (!currentQ || mode !== "PRACTICE") return;
    const ans = answers[currentQ.id];
    let isCorrect: boolean | null = null;

    if (currentQ.type === "MCQ" && ans?.selectedOptionId) {
      const correct = currentQ.options.find(o => o.isCorrect);
      isCorrect = ans.selectedOptionId === correct?.id;
    } else if (currentQ.type === "MSQ" && ans?.selectedOptions?.length) {
      const correctIds = currentQ.options.filter(o => o.isCorrect).map(o => o.id);
      const allCorrect = correctIds.every(id => (ans.selectedOptions ?? []).includes(id));
      const noWrong = (ans.selectedOptions ?? []).every(id => correctIds.includes(id));
      isCorrect = allCorrect && noWrong;
    } else if (currentQ.type === "NAT" && ans?.natValue !== undefined && ans?.natValue !== null) {
      const nat = currentQ.natAnswer;
      if (nat?.exactValue !== null && nat?.exactValue !== undefined) {
        isCorrect = Math.abs(ans.natValue - nat.exactValue) < 0.01;
      } else if (nat?.minValue !== null && nat?.maxValue !== null) {
        isCorrect = ans.natValue >= (nat?.minValue ?? 0) && ans.natValue <= (nat?.maxValue ?? 0);
      }
    }

    setLastResult({ isCorrect, explanation: currentQ.explanation });
    setShowResult(true);
  };

  const handleAutoSubmit = async () => {
    const totalTime = mode === "EXAM" ? test.duration * 60 : Math.round((Date.now() - questionStartTime.current) / 1000);
    await handleSubmit(totalTime);
  };

  const handleSubmit = async (timeSpent?: number) => {
    if (submitting) return;
    setSubmitting(true);
    if (timerRef.current) clearInterval(timerRef.current);
    const spent = timeSpent ?? (test.duration * 60 - timeRemaining);
    try {
      await onSubmit(answers, spent);
    } finally {
      setSubmitting(false);
    }
  };

  const getQuestionStatus = (qId: string): QuestionStatus => {
    const ans = answers[qId];
    if (!ans?.isVisited) return "not-visited";
    const hasAnswer = !!(ans.selectedOptionId || (ans.selectedOptions?.length ?? 0) > 0 || ans.natValue !== undefined);
    if (ans.isMarkedReview && hasAnswer) return "answered-marked";
    if (ans.isMarkedReview) return "marked";
    if (hasAnswer) return "answered";
    return "visited";
  };

  const statusColors: Record<QuestionStatus, string> = {
    "not-visited": "bg-gray-700 text-gray-400 border border-gray-600",
    "visited": "bg-red-900/60 text-red-300 border border-red-700",
    "answered": "bg-emerald-700 text-white border border-emerald-600",
    "marked": "bg-purple-800 text-white border border-purple-600",
    "answered-marked": "bg-purple-700 text-white border border-purple-500 ring-1 ring-emerald-400",
  };

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  const answered = questions.filter(q => {
    const ans = answers[q.id];
    return !!(ans?.selectedOptionId || (ans?.selectedOptions?.length ?? 0) > 0 || ans?.natValue !== undefined);
  }).length;
  const marked = questions.filter(q => answers[q.id]?.isMarkedReview).length;
  const notVisited = questions.filter(q => !answers[q.id]?.isVisited).length;

  if (!currentQ) return <div className="text-white p-8">No questions found.</div>;

  const currentAnswer = answers[currentQ.id];
  const isAnswered = !!(currentAnswer?.selectedOptionId || (currentAnswer?.selectedOptions?.length ?? 0) > 0 || currentAnswer?.natValue !== undefined);

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-800 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-4">
          <div>
            <div className="text-xs text-indigo-400 font-medium uppercase tracking-wide">GATE 2027 Mock Test</div>
            <div className="text-sm font-semibold text-white truncate max-w-[200px]">{test.name}</div>
          </div>
          {mode !== "EXAM" && (
            <Badge variant={mode === "PRACTICE" ? "info" : "warning"}>{mode}</Badge>
          )}
        </div>
        <div className="flex items-center gap-3">
          {/* Timer */}
          {mode === "EXAM" && (
            <div className={cn("flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono text-sm font-bold", timeRemaining < 300 ? "bg-red-900/50 text-red-300 animate-pulse" : "bg-gray-800 text-white")}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              {formatTime(timeRemaining)}
            </div>
          )}
          {/* Calculator button */}
          <button
            onClick={() => setShowCalc(c => !c)}
            className={cn("p-2 rounded-lg transition-colors", showCalc ? "bg-indigo-600 text-white" : "bg-gray-800 text-gray-400 hover:text-white")}
            title="Scientific Calculator"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="10" y2="10"/><line x1="12" y1="10" x2="14" y2="10"/><line x1="16" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="10" y2="14"/><line x1="12" y1="14" x2="14" y2="14"/><line x1="16" y1="14" x2="16" y2="18"/><line x1="8" y1="18" x2="10" y2="18"/><line x1="12" y1="18" x2="14" y2="18"/>
            </svg>
          </button>
          {/* Palette toggle for mobile */}
          <button onClick={() => setShowPalette(s => !s)} className="lg:hidden p-2 rounded-lg bg-gray-800 text-gray-400">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16"/></svg>
          </button>
          <Button size="sm" variant="danger" onClick={() => setShowSubmitConfirm(true)} disabled={submitting}>
            Submit Test
          </Button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main Question Area */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {/* Question header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <span className="text-gray-400 text-sm">Q{currentIndex + 1} of {questions.length}</span>
              <Badge variant={currentQ.difficulty === "EASY" ? "success" : currentQ.difficulty === "HARD" ? "danger" : "warning"}>
                {currentQ.difficulty}
              </Badge>
              <Badge variant="default">{currentQ.type}</Badge>
              <span className="text-xs text-gray-500">Marks: +{currentQ.marks} / −{currentQ.negativeMarks.toFixed(2)}</span>
            </div>
            <div className="flex gap-2">
              <button onClick={handleMarkReview} className={cn("text-xs px-3 py-1.5 rounded-lg border transition-colors", currentAnswer?.isMarkedReview ? "border-purple-500 bg-purple-900/30 text-purple-300" : "border-gray-600 text-gray-400 hover:border-gray-400")}>
                {currentAnswer?.isMarkedReview ? "✓ Marked" : "Mark for Review"}
              </button>
              <button onClick={handleClearAnswer} className="text-xs px-3 py-1.5 rounded-lg border border-gray-600 text-gray-400 hover:border-gray-400 transition-colors">
                Clear
              </button>
            </div>
          </div>

          {/* Question content */}
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-5 mb-4">
            {currentQ.svgDiagram && (
              <div className="mb-4 flex justify-center" dangerouslySetInnerHTML={{ __html: currentQ.svgDiagram }} />
            )}
            {currentQ.imageUrl && (
              <img src={currentQ.imageUrl} alt="Question diagram" className="max-w-full mb-4 rounded-lg" />
            )}
            <QuestionRenderer content={currentQ.content} className="text-base" />
          </div>

          {/* Answer area */}
          {currentQ.type === "MCQ" && (
            <div className="space-y-2">
              {currentQ.options.map((opt, i) => {
                const selected = currentAnswer?.selectedOptionId === opt.id;
                const isCorrectOpt = opt.isCorrect;
                const showCorrect = showResult && isCorrectOpt;
                const showWrong = showResult && selected && !isCorrectOpt;
                return (
                  <button
                    key={opt.id}
                    onClick={() => handleSelectOption(opt.id)}
                    className={cn(
                      "w-full text-left flex items-start gap-3 p-4 rounded-xl border transition-all",
                      showCorrect ? "border-emerald-500 bg-emerald-900/20" :
                      showWrong ? "border-red-500 bg-red-900/20" :
                      selected ? "border-indigo-500 bg-indigo-900/20" :
                      "border-gray-700 bg-gray-900 hover:border-gray-500"
                    )}
                  >
                    <span className={cn("flex-shrink-0 w-7 h-7 rounded-full border flex items-center justify-center text-sm font-medium", selected ? "border-indigo-500 bg-indigo-600 text-white" : "border-gray-600 text-gray-400")}>
                      {opt.label}
                    </span>
                    <span className="flex-1"><OptionRenderer content={opt.content} /></span>
                    {showCorrect && <span className="text-emerald-400 text-lg">✓</span>}
                    {showWrong && <span className="text-red-400 text-lg">✗</span>}
                  </button>
                );
              })}
            </div>
          )}

          {currentQ.type === "MSQ" && (
            <div className="space-y-2">
              <p className="text-xs text-amber-400 mb-2">Select all correct options. No negative marking.</p>
              {currentQ.options.map((opt) => {
                const selected = (currentAnswer?.selectedOptions ?? []).includes(opt.id);
                const isCorrectOpt = opt.isCorrect;
                const showCorrect = showResult && isCorrectOpt;
                const showWrong = showResult && selected && !isCorrectOpt;
                return (
                  <button key={opt.id} onClick={() => handleSelectOption(opt.id)} className={cn("w-full text-left flex items-start gap-3 p-4 rounded-xl border transition-all", showCorrect ? "border-emerald-500 bg-emerald-900/20" : showWrong ? "border-red-500 bg-red-900/20" : selected ? "border-indigo-500 bg-indigo-900/20" : "border-gray-700 bg-gray-900 hover:border-gray-500")}>
                    <span className={cn("flex-shrink-0 w-7 h-7 rounded border-2 flex items-center justify-center", selected ? "border-indigo-500 bg-indigo-600" : "border-gray-600")}>
                      {selected && <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7"/></svg>}
                    </span>
                    <span className="text-sm text-gray-400 font-medium mr-1">{opt.label}.</span>
                    <span className="flex-1"><OptionRenderer content={opt.content} /></span>
                  </button>
                );
              })}
            </div>
          )}

          {currentQ.type === "NAT" && (
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
              <p className="text-sm text-gray-400 mb-4">Enter your numeric answer. No negative marking for NAT.</p>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  value={natInput}
                  onChange={e => handleNATInput(e.target.value)}
                  placeholder="Enter numeric answer..."
                  step="any"
                  className="flex-1 bg-gray-950 border border-gray-600 rounded-lg px-4 py-3 text-white text-lg font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button onClick={() => setShowCalc(true)} className="px-4 py-3 bg-indigo-900/40 border border-indigo-700 rounded-lg text-indigo-400 text-sm hover:bg-indigo-900/60">
                  Calc
                </button>
              </div>
              {showResult && currentQ.natAnswer && (
                <div className="mt-3 text-sm">
                  <span className="text-gray-400">Correct answer: </span>
                  <span className="text-emerald-400 font-mono">
                    {currentQ.natAnswer.exactValue !== null ? currentQ.natAnswer.exactValue : `[${currentQ.natAnswer.minValue}, ${currentQ.natAnswer.maxValue}]`}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Practice mode: check answer */}
          {mode === "PRACTICE" && isAnswered && !showResult && (
            <div className="mt-4">
              <Button onClick={handleCheckAnswer} variant="secondary">Check Answer</Button>
            </div>
          )}

          {/* Answer result (practice mode) */}
          {showResult && lastResult && (
            <div className={cn("mt-4 p-4 rounded-xl border", lastResult.isCorrect ? "border-emerald-600 bg-emerald-900/20" : lastResult.isCorrect === false ? "border-red-600 bg-red-900/20" : "border-gray-600 bg-gray-800")}>
              <div className={cn("font-semibold mb-2", lastResult.isCorrect ? "text-emerald-400" : lastResult.isCorrect === false ? "text-red-400" : "text-gray-400")}>
                {lastResult.isCorrect ? "✓ Correct!" : lastResult.isCorrect === false ? "✗ Incorrect" : "Not answered"}
              </div>
              {lastResult.explanation && (
                <div className="text-sm text-gray-300">
                  <span className="text-gray-500 font-medium">Explanation: </span>
                  <QuestionRenderer content={lastResult.explanation} className="inline" />
                </div>
              )}
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between mt-6">
            <Button variant="secondary" disabled={currentIndex === 0} onClick={() => setCurrentIndex(i => i - 1)}>
              ← Previous
            </Button>
            <span className="text-sm text-gray-500">{currentIndex + 1} / {questions.length}</span>
            <Button variant="primary" disabled={currentIndex === questions.length - 1} onClick={() => setCurrentIndex(i => i + 1)}>
              Next →
            </Button>
          </div>
        </main>

        {/* Right Sidebar - Question Palette */}
        <aside className={cn("w-72 bg-gray-900 border-l border-gray-800 overflow-y-auto flex-shrink-0", "hidden lg:block", showPalette && "fixed inset-y-0 right-0 z-40 block lg:relative")}>
          <div className="p-4">
            {/* Stats */}
            <div className="grid grid-cols-2 gap-2 mb-4">
              <div className="bg-emerald-900/20 border border-emerald-800 rounded-lg p-2 text-center">
                <div className="text-lg font-bold text-emerald-400">{answered}</div>
                <div className="text-xs text-gray-500">Answered</div>
              </div>
              <div className="bg-red-900/20 border border-red-800 rounded-lg p-2 text-center">
                <div className="text-lg font-bold text-red-400">{questions.length - answered - marked}</div>
                <div className="text-xs text-gray-500">Unanswered</div>
              </div>
              <div className="bg-purple-900/20 border border-purple-800 rounded-lg p-2 text-center">
                <div className="text-lg font-bold text-purple-400">{marked}</div>
                <div className="text-xs text-gray-500">Marked</div>
              </div>
              <div className="bg-gray-800 border border-gray-700 rounded-lg p-2 text-center">
                <div className="text-lg font-bold text-gray-400">{notVisited}</div>
                <div className="text-xs text-gray-500">Not Visited</div>
              </div>
            </div>

            {/* Legend */}
            <div className="mb-3 space-y-1">
              {[
                { status: "not-visited", label: "Not Visited" },
                { status: "visited", label: "Not Answered" },
                { status: "answered", label: "Answered" },
                { status: "marked", label: "Marked for Review" },
                { status: "answered-marked", label: "Answered + Marked" },
              ].map(({ status, label }) => (
                <div key={status} className="flex items-center gap-2 text-xs text-gray-500">
                  <div className={cn("w-5 h-5 rounded text-xs flex items-center justify-center", statusColors[status as QuestionStatus])}>
                    <span className="text-xs">1</span>
                  </div>
                  {label}
                </div>
              ))}
            </div>

            <div className="text-xs text-gray-500 font-medium mb-2 uppercase tracking-wide">Question Palette</div>
            <div className="grid grid-cols-5 gap-1.5">
              {questions.map((q, i) => {
                const status = getQuestionStatus(q.id);
                return (
                  <button
                    key={q.id}
                    onClick={() => { setCurrentIndex(i); setShowPalette(false); }}
                    className={cn("w-full aspect-square rounded-lg text-xs font-semibold transition-all hover:scale-105", statusColors[status], i === currentIndex && "ring-2 ring-white ring-offset-1 ring-offset-gray-900")}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* Calculator */}
      {showCalc && <Calculator onClose={() => setShowCalc(false)} />}

      {/* Submit confirmation modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="bg-gray-800 border border-gray-700 rounded-2xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-semibold text-white mb-2">Submit Test?</h3>
            <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
              <div className="bg-emerald-900/20 rounded-lg p-3 text-center">
                <div className="text-emerald-400 text-xl font-bold">{answered}</div>
                <div className="text-gray-400">Answered</div>
              </div>
              <div className="bg-red-900/20 rounded-lg p-3 text-center">
                <div className="text-red-400 text-xl font-bold">{questions.length - answered}</div>
                <div className="text-gray-400">Unattempted</div>
              </div>
            </div>
            <p className="text-sm text-gray-400 mb-4">Are you sure you want to submit? You cannot change answers after submission.</p>
            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setShowSubmitConfirm(false)}>Cancel</Button>
              <Button variant="danger" className="flex-1" loading={submitting} onClick={() => { setShowSubmitConfirm(false); handleSubmit(); }}>Submit</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
