import { z } from "zod";

export const SubjectSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  description: z.string().max(500).optional(),
  order: z.number().int().min(0).default(0),
  enabled: z.boolean().default(true),
});

export const TopicSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/),
  description: z.string().max(500).optional(),
  subjectId: z.string().cuid(),
  order: z.number().int().min(0).default(0),
  enabled: z.boolean().default(true),
});

export const TestSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/),
  description: z.string().max(1000).optional(),
  instructions: z.string().max(5000).optional(),
  subjectId: z.string().cuid().optional().nullable(),
  topicId: z.string().cuid().optional().nullable(),
  duration: z.number().int().min(1).max(600).default(180),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  isPublished: z.boolean().default(false),
  isFullTest: z.boolean().default(false),
  order: z.number().int().min(0).default(0),
});

const OptionSchema = z.object({
  id: z.string().optional(),
  label: z.string().min(1).max(5),
  content: z.string().min(1, "Option content is required"),
  isCorrect: z.boolean().default(false),
  order: z.number().int().min(0),
});

const NatAnswerSchema = z.object({
  exactValue: z.number().optional().nullable(),
  minValue: z.number().optional().nullable(),
  maxValue: z.number().optional().nullable(),
  decimalPlaces: z.number().int().min(0).max(6).default(2),
});

export const QuestionSchema = z.object({
  type: z.enum(["MCQ", "MSQ", "NAT"]),
  content: z.string().min(1, "Question content is required"),
  imageUrl: z.string().url().optional().nullable(),
  svgDiagram: z.string().optional().nullable(),
  subjectId: z.string().cuid().optional().nullable(),
  topicId: z.string().cuid().optional().nullable(),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  marks: z.number().min(0).max(100).default(1),
  negativeMarks: z.number().min(0).max(100).default(0),
  explanation: z.string().max(5000).optional().nullable(),
  tags: z.array(z.string().max(50)).default([]),
  isActive: z.boolean().default(true),
  options: z.array(OptionSchema).optional().default([]),
  natAnswer: NatAnswerSchema.optional().nullable(),
  mcqCorrectOptionIndex: z.number().int().min(0).optional(),
  msqCorrectOptionIndices: z.array(z.number().int().min(0)).optional(),
  externalId: z.string().optional().nullable(),
});

export const AttemptSubmitSchema = z.object({
  attemptId: z.string().cuid(),
  answers: z.record(
    z.string(),
    z.object({
      selectedOptionId: z.string().optional(),
      selectedOptions: z.array(z.string()).optional(),
      natValue: z.number().optional().nullable(),
      isMarkedReview: z.boolean().optional(),
      isVisited: z.boolean().optional(),
      timeSpent: z.number().int().min(0).optional(),
    })
  ),
  timeSpent: z.number().int().min(0),
});

export const SaveAnswerSchema = z.object({
  attemptId: z.string().cuid(),
  questionId: z.string().cuid(),
  selectedOptionId: z.string().optional().nullable(),
  selectedOptions: z.array(z.string()).optional(),
  natValue: z.number().optional().nullable(),
  isMarkedReview: z.boolean().optional(),
  isVisited: z.boolean().optional(),
  timeSpent: z.number().int().min(0).optional(),
});

export const QuestionImportSchema = z.object({
  id: z.string().optional(),
  type: z.enum(["MCQ", "MSQ", "NAT"]),
  question: z.string().min(1),
  options: z.array(z.string()).optional(),
  answer: z.union([z.number(), z.array(z.number())]).optional(),
  natAnswer: z.object({
    exact: z.number().optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    decimalPlaces: z.number().optional(),
  }).optional(),
  marks: z.number().optional(),
  negativeMarks: z.number().optional(),
  explanation: z.string().optional(),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
  tags: z.array(z.string()).optional(),
});

export type SubjectInput = z.infer<typeof SubjectSchema>;
export type TopicInput = z.infer<typeof TopicSchema>;
export type TestInput = z.infer<typeof TestSchema>;
export type QuestionInput = z.infer<typeof QuestionSchema>;
export type AttemptSubmitInput = z.infer<typeof AttemptSubmitSchema>;
export type SaveAnswerInput = z.infer<typeof SaveAnswerSchema>;
