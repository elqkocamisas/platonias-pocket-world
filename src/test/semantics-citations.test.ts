import { describe, expect, it } from "vitest";

import {
  allCitationsValid,
  citationChunk,
  filterVerifiedConcepts,
  filterVerifiedQuestions,
  isVerifiedCitation,
  locateCitation,
  normalizeCitationText,
} from "@/lib/semantics/citations";
import type { SemanticConcept, SemanticQuestion } from "@/lib/semantics/types";

const SOURCE =
  "El miedo a la autoridad organiza la obediencia. Bien-estar y poder se cruzan en el pasaje.";

function concept(citation: string): SemanticConcept {
  return {
    id: "c1",
    docId: "d1",
    sectionId: "s1",
    sectionIndex: 0,
    label: "Miedo",
    normalizedKey: "miedo",
    definition: "Afecto que organiza la obediencia.",
    keywords: ["miedo"],
    importance: 2,
    relations: [],
    citation,
    chunkIds: [],
    source: "semantic",
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

function question(quote: string): SemanticQuestion {
  return {
    id: "q1",
    docId: "d1",
    sectionId: "s1",
    sectionIndex: 0,
    conceptId: "c1",
    conceptLabel: "Miedo",
    prompt: "¿Qué afirma el pasaje?",
    answer: "Que el miedo organiza la obediencia.",
    citation: { docId: "d1", docName: "Fuente", quote, score: 1 },
    sourceChunkId: "chunk-1",
    engine: "semantic",
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("semántica: citas verificadas", () => {
  it("normaliza mayúsculas, tildes, espacios y guiones", () => {
    expect(normalizeCitationText("  BIEN-ESTAR   y PODER ")).toBe("bienestar y poder");
    expect(isVerifiedCitation("BIEN-ESTAR y poder", SOURCE)).toBe(true);
    expect(isVerifiedCitation("El miedo a la autoridad", SOURCE)).toBe(true);
  });

  it("descarta citas inventadas o demasiado cortas", () => {
    expect(isVerifiedCitation("Una cita que no existe en el texto", SOURCE)).toBe(false);
    expect(isVerifiedCitation("miedo", SOURCE)).toBe(false);
    expect(locateCitation("El miedo a la autoridad organiza la desobediencia.", SOURCE)).toBeNull();
  });

  it("devuelve el fragmento original cuando solo cambia el formato", () => {
    const source = "Bien-estar   y poder se cruzan en el pasaje.";
    expect(locateCitation("BIEN-ESTAR y PODER", source)).toBe("Bien-estar   y poder");

    const lineBreak = "bien-\nestar y poder";
    expect(locateCitation("bienestar y poder", lineBreak)).toBe("bien-\nestar y poder");
  });

  it("respeta fronteras de palabra", () => {
    expect(locateCitation("miedo", "El miedoso teme.", 1)).toBeNull();
    expect(locateCitation("miedo", "El miedo teme.", 1)).toBe("miedo");
  });

  it("usa la primera aparición cuando el texto se repite", () => {
    const source = "Miedo y poder. miedo   y poder.";
    expect(locateCitation("MIEDO Y PODER", source)).toBe("Miedo y poder");
  });

  it("filtra conceptos y preguntas y localiza el chunk", () => {
    const chunks = [{ id: "chunk-1", docId: "d1", docName: "Fuente", index: 0, text: SOURCE }];
    expect(citationChunk("El miedo a la autoridad", chunks)?.id).toBe("chunk-1");
    expect(
      filterVerifiedConcepts([concept("El miedo a la autoridad"), concept("inventada")], SOURCE),
    ).toHaveLength(1);
    expect(
      filterVerifiedQuestions([question("Bien-estar y poder"), question("inventada")], SOURCE),
    ).toHaveLength(1);
    expect(allCitationsValid([concept("El miedo a la autoridad")], SOURCE)).toBe(true);
    expect(allCitationsValid([concept("inventada")], SOURCE)).toBe(false);
  });
});
