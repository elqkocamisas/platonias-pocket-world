import type { RagChunk, RagDocument } from "@/lib/rag";

import type { SemanticConcept, SemanticQuestion } from "./types";

export function normalizeCitationText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2010-\u2015-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function isVerifiedCitation(citation: string, source: string, minChars = 12): boolean {
  const normalizedCitation = normalizeCitationText(citation);
  if (normalizedCitation.length < minChars) return false;
  return normalizeCitationText(source).includes(normalizedCitation);
}

export function citationChunk(citation: string, chunks: readonly RagChunk[]): RagChunk | null {
  return chunks.find((chunk) => isVerifiedCitation(citation, chunk.text, 1)) ?? null;
}

export function filterVerifiedConcepts(
  concepts: readonly SemanticConcept[],
  source: string,
): SemanticConcept[] {
  return concepts.filter((concept) => isVerifiedCitation(concept.citation, source));
}

export function filterVerifiedQuestions(
  questions: readonly SemanticQuestion[],
  source: string,
): SemanticQuestion[] {
  return questions.filter((question) => isVerifiedCitation(question.citation.quote, source));
}

export function allCitationsValid(items: readonly { citation: string }[], source: string): boolean {
  return items.every((item) => isVerifiedCitation(item.citation, source));
}

export function documentTextForCitations(document: RagDocument): string {
  return document.chunks.map((chunk) => chunk.text).join("\n\n");
}
