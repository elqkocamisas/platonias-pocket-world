import type { RagChunk, RagDocument } from "@/lib/rag";

import type { SemanticConcept, SemanticQuestion } from "./types";

type NormalizedText = {
  text: string;
  offsets: number[];
};

const DASH = /[\u00ad\u2010-\u2015-]/;
const WORD = /[a-z0-9]/;

function normalizeWithOffsets(value: string): NormalizedText {
  const chars: string[] = [];
  const offsets: number[] = [];
  let pendingSpace = false;
  let joinAfterDash = false;

  for (let index = 0; index < value.length; index += 1) {
    const char = value[index] ?? "";
    if (DASH.test(char)) {
      const previous = value[index - 1];
      joinAfterDash = Boolean(previous && !/\s/.test(previous));
      continue;
    }
    if (/\s/.test(char)) {
      if (!joinAfterDash) pendingSpace = true;
      continue;
    }

    const normalized = char
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    for (const piece of normalized) {
      if (pendingSpace) {
        if (chars.length > 0) {
          chars.push(" ");
          offsets.push(index);
        }
        pendingSpace = false;
      }
      chars.push(piece);
      offsets.push(index);
    }
    joinAfterDash = false;
  }

  return { text: chars.join(""), offsets };
}

function hasWordBoundaries(source: string, start: number, end: number): boolean {
  const before = start > 0 ? source[start - 1] : undefined;
  const after = end < source.length ? source[end] : undefined;
  return !(before && WORD.test(before)) && !(after && WORD.test(after));
}

export function normalizeCitationText(value: string): string {
  return normalizeWithOffsets(value).text;
}

export function locateCitation(citation: string, source: string, minChars = 12): string | null {
  const normalizedCitation = normalizeCitationText(citation);
  if (normalizedCitation.length < minChars) return null;

  const normalizedSource = normalizeWithOffsets(source);
  const start = normalizedSource.text.indexOf(normalizedCitation);
  if (start < 0) return null;

  const end = start + normalizedCitation.length;
  if (!hasWordBoundaries(normalizedSource.text, start, end)) return null;

  const originalStart = normalizedSource.offsets[start];
  const originalEnd = normalizedSource.offsets[end - 1];
  if (originalStart === undefined || originalEnd === undefined) return null;

  return source.slice(originalStart, originalEnd + 1);
}

export function isVerifiedCitation(citation: string, source: string, minChars = 12): boolean {
  return locateCitation(citation, source, minChars) !== null;
}

export function citationChunk(citation: string, chunks: readonly RagChunk[]): RagChunk | null {
  return chunks.find((chunk) => locateCitation(citation, chunk.text, 1) !== null) ?? null;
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
