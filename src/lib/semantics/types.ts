import type { RagCitation } from "@/lib/rag";

export const SEMANTICS_DB_VERSION = 1;
export const SEMANTIC_PROMPT_VERSION = "semantics-v1";
export const SECTION_MIN_CHARS = 8_000;
export const SECTION_MAX_CHARS = 10_000;
export const FIRST_SECTION_CONCEPTS = 5;

export type SemanticEngine = "semantic" | "local";

export type DocumentSection = {
  id: string;
  docId: string;
  docName: string;
  index: number;
  heading: string | null;
  text: string;
  charCount: number;
  startChunkId: string | null;
  endChunkId: string | null;
  hash: string;
  createdAt: string;
};

export type SemanticConcept = {
  id: string;
  docId: string;
  sectionId: string;
  sectionIndex: number;
  label: string;
  normalizedKey: string;
  definition: string;
  keywords: string[];
  importance: 1 | 2 | 3;
  relations: string[];
  citation: string;
  chunkIds: string[];
  source: SemanticEngine;
  createdAt: string;
};

export type SemanticQuestion = {
  id: string;
  docId: string;
  sectionId: string;
  sectionIndex: number;
  conceptId: string;
  conceptLabel: string;
  prompt: string;
  answer: string;
  citation: RagCitation;
  sourceChunkId: string;
  engine: SemanticEngine;
  createdAt: string;
};

export type SemanticJobKind = "concepts" | "questions";
export type SemanticJobStatus = "queued" | "running" | "done" | "failed" | "paused" | "cancelled";

export type SemanticJob = {
  id: string;
  docId: string;
  sectionId: string;
  sectionIndex: number;
  kind: SemanticJobKind;
  status: SemanticJobStatus;
  attempts: number;
  nextRunAt: string;
  lastErrorCode: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SemanticProgress = {
  total: number;
  done: number;
  failed: number;
  paused: number;
  currentSection: number | null;
  currentKind: SemanticJobKind | null;
};

export type SemanticEstimate = {
  sections: number;
  conceptCalls: number;
  questionCalls: number;
  totalCalls: number;
  estimatedSeconds: number;
};

export type SemanticEvaluation = {
  verdict: "correct" | "partial" | "incorrect";
  score: number;
  reasoning: string;
  citation: RagCitation | null;
  engine: SemanticEngine;
  matchedTerms?: string[];
  missingTerms?: string[];
  coverage?: number;
  overlap?: number;
};

export type SemanticData = {
  sections: DocumentSection[];
  concepts: SemanticConcept[];
  questions: SemanticQuestion[];
  jobs: SemanticJob[];
};
