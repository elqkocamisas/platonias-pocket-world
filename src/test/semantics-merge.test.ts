import { describe, expect, it } from "vitest";

import { buildTopicGraph } from "@/lib/semantics/graph";
import { lexicalSimilarity, mergeConcepts } from "@/lib/semantics/merge";
import type { SemanticConcept } from "@/lib/semantics/types";

function concept(label: string, sectionIndex: number, relations: string[] = []): SemanticConcept {
  return {
    id: `c-${label}`,
    docId: "d1",
    sectionId: `s-${sectionIndex}`,
    sectionIndex,
    label,
    normalizedKey: label.toLowerCase(),
    definition: `Definición de ${label}.`,
    keywords: [label.toLowerCase()],
    importance: sectionIndex === 0 ? 3 : 1,
    relations,
    citation: `Cita de ${label}.`,
    chunkIds: [],
    source: "semantic",
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("semántica: fusión y grafo", () => {
  it("fusiona etiquetas normalizadas y conserva la mayor importancia", () => {
    const merged = mergeConcepts([
      concept("Miedo y autoridad", 0),
      concept("miedo y autoridad", 1),
      concept("Poder", 0),
    ]);
    expect(merged).toHaveLength(2);
    const miedo = merged.find((item) => item.label.toLowerCase().includes("miedo"));
    expect(miedo?.importance).toBe(3);
  });

  it("mide similitud léxica sin embeddings", () => {
    expect(lexicalSimilarity("miedo autoridad", "miedo autoridad")).toBe(1);
    expect(lexicalSimilarity("miedo autoridad", "poder obediencia")).toBe(0);
  });

  it("construye prerrequisitos solo con etiquetas conocidas", () => {
    const graph = buildTopicGraph([
      concept("Miedo", 0, ["Autoridad", "Inventado"]),
      concept("Autoridad", 1),
    ]);
    expect(graph.topics).toEqual(["Miedo", "Autoridad"]);
    expect(graph.prerequisites["Miedo"]).toEqual(["Autoridad"]);
  });
});
