import type { RagCitation } from "@/lib/rag";

export type Concept = {
  id: string;
  docId: string;
  docName: string;
  label: string;
  normalizedKey: string;
  keywords: string[];
  passage: string;
  chunkIds: string[];
  createdAt: string;
};

export type StudyQuestion = {
  id: string;
  conceptId: string;
  conceptLabel: string;
  docId: string;
  docName: string;
  prompt: string;
  citation: RagCitation;
  referenceTerms: string[];
  sourceChunkId: string;
  createdAt: string;
  audited?: boolean;
};

export type Verdict = "correct" | "partial" | "incorrect";

export type AnswerEvaluation = {
  verdict: Verdict;
  score: number;
  reasoning: string;
  matchedTerms: string[];
  missingTerms: string[];
  coverage: number;
  overlap: number;
  citation?: RagCitation;
  engine?: "local" | "semantic";
};

export type Hint = {
  level: 1 | 2 | 3;
  text: string;
};

export type Reprompt = {
  text: string;
  focusTerms: string[];
};

export type Explanation = {
  text: string;
  citation: RagCitation;
};

export type Attempt = {
  id: string;
  questionId: string;
  conceptId: string;
  sessionId: string;
  answer: string;
  evaluation: AnswerEvaluation;
  createdAt: string;
};

export type ReviewState = {
  questionId: string;
  ease: number;
  intervalDays: number;
  repetitions: number;
  dueAt: string;
  lastReviewedAt: string | null;
  lapses: number;
};

export type Gap = {
  conceptId: string;
  docId: string;
  label: string;
  attempts: number;
  failures: number;
  priority: number;
  lastVerdict: Verdict;
  lastAttemptAt: string;
  updatedAt: string;
};

export type StudySession = {
  id: string;
  startedAt: string;
  endedAt: string | null;
  questionIds: string[];
  attempts: number;
  correct: number;
  partial: number;
  incorrect: number;
};
