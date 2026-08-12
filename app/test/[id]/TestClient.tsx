"use client";
import { useRouter } from "next/navigation";
import { TestEngine } from "@/components/test/TestEngine";
import type { TestWithQuestions, AttemptAnswer } from "@/types";
import toast from "react-hot-toast";

interface TestClientProps {
  test: TestWithQuestions;
  attemptId: string;
  mode: "EXAM" | "PRACTICE" | "REVISION";
  initialAnswers: Record<string, AttemptAnswer>;
}

export function TestClient({ test, attemptId, mode, initialAnswers }: TestClientProps) {
  const router = useRouter();

  const handleSubmit = async (answers: Record<string, AttemptAnswer>, timeSpent: number) => {
    const res = await fetch(`/api/attempts/${attemptId}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers, timeSpent }),
    });
    if (!res.ok) {
      toast.error("Failed to submit. Please try again.");
      return;
    }
    toast.success("Test submitted!");
    router.push(`/results/${attemptId}`);
  };

  return <TestEngine test={test} attemptId={attemptId} mode={mode} initialAnswers={initialAnswers} onSubmit={handleSubmit} />;
}
