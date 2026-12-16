import { describe, expect, it } from "vitest";

import type { StudyQuestion } from "@/lib/academy/types";
import { buildSemanticReprompt } from "@/lib/semantics/evaluate";
import {
  filterDuplicateQuestions,
  isAcceptableQuestion,
  questionLeaksAnswer,
} from "@/lib/semantics/quality";

const SOURCE = "El miedo a la autoridad organiza la obediencia.";

describe("semántica: calidad de preguntas", () => {
  it("rechaza preguntas que contienen la respuesta", () => {
    expect(questionLeaksAnswer("¿Qué organiza el miedo?", "La obediencia.")).toBe(false);
    expect(questionLeaksAnswer("El miedo organiza la obediencia", "La obediencia.")).toBe(true);
  });

  it("exige cita verificada y enunciado suficiente", () => {
    expect(isAcceptableQuestion("¿Qué organiza el miedo?", "La obediencia.", SOURCE, SOURCE)).toBe(
      true,
    );
    expect(
      isAcceptableQuestion("¿Qué organiza el miedo?", "La obediencia.", "inventada", SOURCE),
    ).toBe(false);
    expect(isAcceptableQuestion("¿Y?", "La obediencia.", SOURCE, SOURCE)).toBe(false);
  });

  it("elimina preguntas duplicadas por similitud léxica", () => {
    const questions = [
      { prompt: "¿Qué organiza el miedo?" },
      { prompt: "¿Qué organiza el miedo?" },
      { prompt: "¿Qué es la libertad?" },
    ];
    expect(filterDuplicateQuestions(questions)).toHaveLength(2);
  });

  it("no repite la respuesta en la repregunta semántica", () => {
    const question: StudyQuestion = {
      id: "q1",
      conceptId: "c1",
      conceptLabel: "Miedo",
      docId: "d1",
      docName: "Fuente",
      prompt: "¿Qué organiza el miedo?",
      citation: { docId: "d1", docName: "Fuente", quote: SOURCE, score: 1 },
      referenceTerms: ["miedo", "obediencia"],
      sourceChunkId: "chunk-1",
      createdAt: "2026-01-01T00:00:00.000Z",
    };
    const evaluation = {
      verdict: "incorrect" as const,
      score: 0,
      reasoning: "La respuesta correcta es la obediencia.",
      matchedTerms: [],
      missingTerms: ["miedo"],
      coverage: 0,
      overlap: 0,
    };
    const reprompt = buildSemanticReprompt(question, evaluation, "La obediencia.");
    expect(reprompt.text).not.toContain("La respuesta correcta");
    expect(reprompt.text).toContain("Tu respuesta deja fuera");

    const safe = buildSemanticReprompt(
      question,
      { ...evaluation, reasoning: "Falta explicar la relación entre miedo y autoridad." },
      "La obediencia.",
    );
    expect(safe.text).toContain("El evaluador señala");
  });
});
