import { tokenize } from "@/lib/rag";

import type { SemanticConcept } from "./types";

export function normalizeConceptLabel(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokens(value: string): Set<string> {
  return new Set(tokenize(value));
}

export function lexicalSimilarity(left: string, right: string): number {
  const a = tokens(left);
  const b = tokens(right);
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) if (b.has(token)) intersection += 1;
  return intersection / new Set([...a, ...b]).size;
}

function mergedConcept(base: SemanticConcept, incoming: SemanticConcept): SemanticConcept {
  return {
    ...base,
    definition:
      base.definition.length >= incoming.definition.length ? base.definition : incoming.definition,
    keywords: [...new Set([...base.keywords, ...incoming.keywords])].slice(0, 12),
    importance: Math.max(base.importance, incoming.importance) as 1 | 2 | 3,
    relations: [...new Set([...base.relations, ...incoming.relations])].slice(0, 12),
    citation: base.citation.length >= incoming.citation.length ? base.citation : incoming.citation,
    chunkIds: [...new Set([...base.chunkIds, ...incoming.chunkIds])],
    sectionIndex: Math.min(base.sectionIndex, incoming.sectionIndex),
  };
}

export function mergeConcepts(concepts: readonly SemanticConcept[]): SemanticConcept[] {
  const merged: SemanticConcept[] = [];

  for (const concept of concepts) {
    const normalized = normalizeConceptLabel(concept.label);
    const index = merged.findIndex((candidate) => {
      const candidateKey = normalizeConceptLabel(candidate.label);
      if (candidateKey === normalized) return true;
      return lexicalSimilarity(candidate.label, concept.label) >= 0.8;
    });
    if (index >= 0) {
      const current = merged[index];
      if (current) merged[index] = mergedConcept(current, concept);
    } else {
      merged.push(concept);
    }
  }

  return merged.sort(
    (left, right) => left.sectionIndex - right.sectionIndex || right.importance - left.importance,
  );
}
