import type { QuestionFull, AttemptAnswer, ScoreResult, QuestionResult } from "@/types";

export interface ScoringConfig {
  mcq1Mark: { correct: number; wrong: number };
  mcq2Mark: { correct: number; wrong: number };
  msq: { correct: number; wrong: number };
  nat: { correct: number; wrong: number };
}

export const GATE_SCORING: ScoringConfig = {
  mcq1Mark: { correct: 1, wrong: -1 / 3 },
  mcq2Mark: { correct: 2, wrong: -2 / 3 },
  msq: { correct: 1, wrong: 0 },
  nat: { correct: 1, wrong: 0 },
};

export function evaluateMCQ(
  question: QuestionFull,
  answer: AttemptAnswer
): { isCorrect: boolean | null; marksAwarded: number } {
  if (!answer.selectedOptionId) {
    return { isCorrect: null, marksAwarded: 0 };
  }

  const correctOption = question.options.find((o) => o.isCorrect);
  if (!correctOption) return { isCorrect: null, marksAwarded: 0 };

  const isCorrect = answer.selectedOptionId === correctOption.id;

  if (isCorrect) {
    return { isCorrect: true, marksAwarded: question.marks };
  } else {
    return { isCorrect: false, marksAwarded: -question.negativeMarks };
  }
}

export function evaluateMSQ(
  question: QuestionFull,
  answer: AttemptAnswer
): { isCorrect: boolean | null; marksAwarded: number } {
  const selected = answer.selectedOptions ?? [];

  if (selected.length === 0) {
    return { isCorrect: null, marksAwarded: 0 };
  }

  const correctOptionIds = question.options.filter((o) => o.isCorrect).map((o) => o.id);

  const allCorrectSelected = correctOptionIds.every((id) => selected.includes(id));
  const noWrongSelected = selected.every((id) => correctOptionIds.includes(id));

  const isCorrect = allCorrectSelected && noWrongSelected;

  // MSQ: no negative marks, only full marks for all correct
  return { isCorrect, marksAwarded: isCorrect ? question.marks : 0 };
}

export function evaluateNAT(
  question: QuestionFull,
  answer: AttemptAnswer
): { isCorrect: boolean | null; marksAwarded: number } {
  if (answer.natValue === undefined || answer.natValue === null) {
    return { isCorrect: null, marksAwarded: 0 };
  }

  const nat = question.natAnswer;
  if (!nat) return { isCorrect: null, marksAwarded: 0 };

  let isCorrect = false;

  if (nat.exactValue !== null && nat.exactValue !== undefined) {
    const tolerance = Math.pow(10, -(nat.decimalPlaces ?? 2)) / 2;
    isCorrect = Math.abs(answer.natValue - nat.exactValue) <= tolerance;
  } else if (nat.minValue !== null && nat.maxValue !== null && nat.minValue !== undefined && nat.maxValue !== undefined) {
    isCorrect = answer.natValue >= nat.minValue && answer.natValue <= nat.maxValue;
  }

  return { isCorrect, marksAwarded: isCorrect ? question.marks : 0 };
}

export function evaluateQuestion(
  question: QuestionFull,
  answer: AttemptAnswer
): { isCorrect: boolean | null; marksAwarded: number } {
  switch (question.type) {
    case "MCQ":
      return evaluateMCQ(question, answer);
    case "MSQ":
      return evaluateMSQ(question, answer);
    case "NAT":
      return evaluateNAT(question, answer);
    default:
      return { isCorrect: null, marksAwarded: 0 };
  }
}

export function calculateScore(
  questions: QuestionFull[],
  answers: Record<string, AttemptAnswer>
): ScoreResult {
  const questionResults: QuestionResult[] = [];
  let score = 0;
  let maxScore = 0;
  let correct = 0;
  let wrong = 0;
  let unattempted = 0;

  for (const question of questions) {
    maxScore += question.marks;
    const answer = answers[question.id] ?? {};
    const { isCorrect, marksAwarded } = evaluateQuestion(question, answer);

    questionResults.push({
      questionId: question.id,
      isCorrect,
      marksAwarded,
      maxMarks: question.marks,
      userAnswer: answer,
    });

    if (isCorrect === null) {
      unattempted++;
    } else if (isCorrect) {
      correct++;
      score += marksAwarded;
    } else {
      wrong++;
      score += marksAwarded; // negative marks
    }
  }

  const attempted = correct + wrong;
  const accuracy = attempted > 0 ? (correct / attempted) * 100 : 0;

  return {
    score: Math.max(0, score), // GATE doesn't go below 0
    maxScore,
    correct,
    wrong,
    unattempted,
    accuracy,
    questionResults,
  };
}

export function getNATDisplayValue(natAnswer: { exactValue?: number | null; minValue?: number | null; maxValue?: number | null }): string {
  if (natAnswer.exactValue !== null && natAnswer.exactValue !== undefined) {
    return natAnswer.exactValue.toString();
  }
  if (natAnswer.minValue !== null && natAnswer.maxValue !== null && natAnswer.minValue !== undefined && natAnswer.maxValue !== undefined) {
    return `[${natAnswer.minValue}, ${natAnswer.maxValue}]`;
  }
  return "N/A";
}
