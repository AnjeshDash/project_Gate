export type { QuestionType, Difficulty, TestMode, AttemptStatus, Role } from "@prisma/client";

export interface SubjectWithTopics {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  order: number;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
  topics: TopicBasic[];
  _count?: { questions: number; tests: number };
}

export interface TopicBasic {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  order: number;
  enabled: boolean;
  subjectId: string;
  createdAt: Date;
  updatedAt: Date;
  _count?: { questions: number; tests: number };
}

export interface QuestionOption {
  id: string;
  label: string;
  content: string;
  isCorrect: boolean;
  order: number;
}

export interface NatAnswer {
  exactValue: number | null;
  minValue: number | null;
  maxValue: number | null;
  decimalPlaces: number;
}

export interface QuestionFull {
  id: string;
  externalId: string | null;
  type: "MCQ" | "MSQ" | "NAT";
  content: string;
  imageUrl: string | null;
  svgDiagram: string | null;
  subjectId: string | null;
  topicId: string | null;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  marks: number;
  negativeMarks: number;
  explanation: string | null;
  tags: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  subject?: { id: string; name: string } | null;
  topic?: { id: string; name: string } | null;
  options: QuestionOption[];
  natAnswer?: NatAnswer | null;
  msqAnswers?: { optionId: string }[];
}

export interface TestBasic {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  instructions: string | null;
  subjectId: string | null;
  topicId: string | null;
  duration: number;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  totalMarks: number;
  isPublished: boolean;
  isFullTest: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
  subject?: { id: string; name: string } | null;
  topic?: { id: string; name: string; subject: { id: string; name: string } } | null;
  _count?: { testQuestions: number; attempts: number };
}

export interface TestWithQuestions extends TestBasic {
  testQuestions: Array<{
    id: string;
    order: number;
    marks: number | null;
    negMarks: number | null;
    question: QuestionFull;
  }>;
}

export interface AttemptAnswer {
  questionId: string;
  selectedOptionId?: string;
  selectedOptions?: string[];
  natValue?: number;
  isMarkedReview?: boolean;
  isVisited?: boolean;
  timeSpent?: number;
}

export interface AttemptState {
  attemptId: string;
  testId: string;
  answers: Record<string, AttemptAnswer>;
  currentQuestionIndex: number;
  startedAt: Date;
  timeRemaining: number;
}

export interface ScoreResult {
  score: number;
  maxScore: number;
  correct: number;
  wrong: number;
  unattempted: number;
  accuracy: number;
  questionResults: QuestionResult[];
}

export interface QuestionResult {
  questionId: string;
  isCorrect: boolean | null;
  marksAwarded: number;
  maxMarks: number;
  userAnswer: AttemptAnswer;
}

export interface AnalyticsSummary {
  totalAttempts: number;
  averageScore: number;
  averageAccuracy: number;
  totalTimeSpent: number;
  subjectPerformance: SubjectPerformance[];
  recentAttempts: AttemptSummary[];
}

export interface SubjectPerformance {
  subjectId: string;
  subjectName: string;
  accuracy: number;
  attempts: number;
  topics: TopicPerformance[];
}

export interface TopicPerformance {
  topicId: string;
  topicName: string;
  accuracy: number;
  attempts: number;
}

export interface AttemptSummary {
  id: string;
  testId: string;
  testName: string;
  score: number;
  maxScore: number;
  accuracy: number;
  submittedAt: Date;
  mode: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface QuestionImport {
  id?: string;
  type: "MCQ" | "MSQ" | "NAT";
  question: string;
  options?: string[];
  answer?: number | number[];
  natAnswer?: { exact?: number; min?: number; max?: number; decimalPlaces?: number };
  marks?: number;
  negativeMarks?: number;
  explanation?: string;
  difficulty?: "EASY" | "MEDIUM" | "HARD";
  tags?: string[];
  subject?: string;
  topic?: string;
}
