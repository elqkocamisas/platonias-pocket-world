import { extractQuote, tokenize, type RagChunk, type RagDocument } from "@/lib/rag";

import type { Concept, StudyQuestion } from "./types";

export type BuildQuestionOptions = {
  now?: string;
};

function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function topTerms(text: string, limit: number): string[] {
  const counts = new Map<string, number>();
  for (const term of tokenize(text)) counts.set(term, (counts.get(term) ?? 0) + 1);
  return [...counts.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0], "es"))
    .slice(0, limit)
    .map(([term]) => term);
}

function chooseChunk(concept: Concept, document: RagDocument): RagChunk | undefined {
  for (const chunkId of concept.chunkIds) {
    const found = document.chunks.find((chunk) => chunk.id === chunkId);
    if (found) return found;
  }
  return document.chunks[0];
}

function promptFor(concept: Concept, document: RagDocument): string {
  const parts = concept.label.split(" · ").filter(Boolean);
  const subject = parts.length > 1 ? parts.join(" y ") : concept.label;
  return `¿Qué afirma «${document.name}» sobre ${subject} y qué consecuencia se sigue de ello?`;
}

export function buildQuestion(
  concept: Concept,
  document: RagDocument,
  options: BuildQuestionOptions = {},
): StudyQuestion | null {
  const chunk = chooseChunk(concept, document);
  if (!chunk) return null;

  const passage = concept.passage || chunk.text;
  const quote = extractQuote(passage, `${concept.label} ${normalizeKey(concept.label)}`, 240);
  if (!quote) return null;

  const referenceTerms = [...new Set([...concept.keywords, ...topTerms(quote, 8)])].slice(0, 10);

  return {
    id: `question:${concept.id}:${chunk.id}`,
    conceptId: concept.id,
    conceptLabel: concept.label,
    docId: document.id,
    docName: document.name,
    prompt: promptFor(concept, document),
    citation: {
      docId: document.id,
      docName: document.name,
      quote,
      score: 1,
    },
    referenceTerms,
    sourceChunkId: chunk.id,
    createdAt: options.now ?? new Date().toISOString(),
  };
}

export function buildQuestions(
  document: RagDocument,
  concepts: readonly Concept[],
  options: BuildQuestionOptions = {},
): StudyQuestion[] {
  return concepts
    .map((concept) => buildQuestion(concept, document, options))
    .filter((question): question is StudyQuestion => question !== null);
}
