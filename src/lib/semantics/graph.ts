import { normalizeConceptLabel } from "./merge";
import type { SemanticConcept } from "./types";

export type TopicGraph = {
  topics: string[];
  prerequisites: Record<string, string[]>;
};

export function buildTopicGraph(concepts: readonly SemanticConcept[]): TopicGraph {
  const labels = new Map<string, string>();
  for (const concept of concepts) labels.set(normalizeConceptLabel(concept.label), concept.label);

  const prerequisites: Record<string, string[]> = {};
  for (const concept of concepts) {
    const own = normalizeConceptLabel(concept.label);
    const known = concept.relations
      .map((relation) => labels.get(normalizeConceptLabel(relation)))
      .filter(
        (label): label is string => label !== undefined && normalizeConceptLabel(label) !== own,
      );
    prerequisites[concept.label] = [...new Set(known)];
  }

  return {
    topics: concepts.map((concept) => concept.label),
    prerequisites,
  };
}
