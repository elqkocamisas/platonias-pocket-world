import { describe, expect, it } from "vitest";

import {
  assertHintsDoNotRevealAnswer,
  buildExplanation,
  buildHints,
  buildQuestion,
  buildReprompt,
  createStudySession,
  deriveAcademyContent,
  evaluateAnswer,
  extractConcepts,
  findHintLeaks,
  rankGaps,
  recordSessionAttempt,
  scheduleReview,
  sessionProgress,
  shouldExplain,
  updateGapProfile,
  type ReviewState,
} from "@/lib/academy";
import { buildIndex, chunkText, retrieve, type RagDocument } from "@/lib/rag";

function makeDocument(id: string, name: string, text: string, active = true): RagDocument {
  const chunks = chunkText(text).map((piece, index) => ({
    id: `${id}:${index}`,
    docId: id,
    docName: name,
    index,
    text: piece,
  }));

  return {
    id,
    name,
    kind: "texto",
    size: text.length,
    chars: text.length,
    addedAt: "2026-01-01T00:00:00.000Z",
    active,
    chunks,
  };
}

const DOC = makeDocument(
  "doc-miedo",
  "Sobre el miedo",
  `# Miedo y autoridad

El miedo a la autoridad organiza la obediencia. Quien teme el castigo obedece sin preguntar.

# Legitimidad

La legitimidad se construye cuando el poder parece natural. El silencio protege al que obedece.

# Responsabilidad

La responsabilidad no es culpa individual: también es una respuesta aprendida.`,
);

const NOW = "2026-01-01T00:00:00.000Z";

describe("academia: conceptos y preguntas", () => {
  it("extrae conceptos desde encabezados markdown y conserva sus chunks", () => {
    const concepts = extractConcepts(DOC, { now: NOW });

    expect(concepts.map((concept) => concept.label)).toEqual([
      "Miedo y autoridad",
      "Legitimidad",
      "Responsabilidad",
    ]);
    expect(concepts[0]?.chunkIds.length).toBeGreaterThan(0);
    expect(concepts[0]?.keywords).toContain("miedo");
  });

  it("usa los chunks como respaldo cuando no hay encabezados", () => {
    const plain = makeDocument(
      "doc-plano",
      "Texto plano",
      "La libertad exige valentía. La autonomía se conquista en conflicto con las normas heredadas.",
    );
    const concepts = extractConcepts(plain, { now: NOW });

    expect(concepts.length).toBeGreaterThan(0);
    expect(concepts[0]?.label.length).toBeGreaterThan(0);
    expect(concepts[0]?.chunkIds).toEqual([plain.chunks[0]?.id]);
  });

  it("construye una pregunta con cita textual y términos de referencia", () => {
    const [concept] = extractConcepts(DOC, { now: NOW });
    expect(concept).toBeDefined();
    const question = buildQuestion(concept!, DOC, { now: NOW });

    expect(question?.citation.docId).toBe("doc-miedo");
    expect(question?.citation.quote.length).toBeGreaterThan(10);
    expect(question?.prompt).toContain("Sobre el miedo");
    expect(question?.referenceTerms.length).toBeGreaterThan(0);
  });

  it("deriva solo documentos activos y conserva la relación con el RAG", () => {
    const inactive = { ...DOC, id: "doc-inactivo", active: false };
    const content = deriveAcademyContent([DOC, inactive], { now: NOW });
    const index = buildIndex([DOC]);

    expect(content.questions.length).toBeGreaterThan(0);
    expect(content.questions.every((question) => question.docId === "doc-miedo")).toBe(true);
    expect(retrieve(index, "miedo autoridad", { limit: 1 })[0]?.chunk.docId).toBe("doc-miedo");
  });
});

describe("academia: evaluación heurística", () => {
  const [concept] = extractConcepts(DOC, { now: NOW });
  const question = buildQuestion(concept!, DOC, { now: NOW })!;

  it("marca como correcta una respuesta que cubre los términos y la cita", () => {
    const evaluation = evaluateAnswer(
      "El miedo a la autoridad organiza la obediencia y hace que se evite el castigo.",
      question,
    );

    expect(evaluation.verdict).toBe("correct");
    expect(evaluation.score).toBeGreaterThanOrEqual(0.4);
    expect(evaluation.matchedTerms.length).toBeGreaterThan(0);
  });

  it("marca como parcial una respuesta que solo recoge parte de la idea", () => {
    const evaluation = evaluateAnswer("El miedo a la autoridad.", question);

    expect(evaluation.verdict).toBe("partial");
    expect(evaluation.missingTerms.length).toBeGreaterThan(0);
  });

  it("marca como incorrecta una respuesta sin relación con el pasaje", () => {
    const evaluation = evaluateAnswer("La libertad es una virtud.", question);

    expect(evaluation.verdict).toBe("incorrect");
    expect(evaluation.score).toBeLessThan(0.2);
  });

  it("no evalúa una respuesta vacía como acierto", () => {
    const evaluation = evaluateAnswer("   ", question);

    expect(evaluation.verdict).toBe("incorrect");
    expect(evaluation.score).toBe(0);
  });
});

describe("academia: pistas y repregunta", () => {
  const [concept] = extractConcepts(DOC, { now: NOW });
  const question = buildQuestion(concept!, DOC, { now: NOW })!;

  it("genera tres pistas progresivas sin revelar la respuesta", () => {
    const hints = buildHints(question);

    expect(hints.map((hint) => hint.level)).toEqual([1, 2, 3]);
    expect(findHintLeaks(hints, question)).toEqual([]);
    expect(() => assertHintsDoNotRevealAnswer(hints, question)).not.toThrow();
  });

  it("detecta explícitamente una pista que contiene un término de la respuesta", () => {
    const leaking = [{ level: 1 as const, text: "Piensa en el miedo." }];

    expect(findHintLeaks(leaking, question)).toContain("miedo");
    expect(() => assertHintsDoNotRevealAnswer(leaking, question)).toThrow(/revelan/);
  });

  it("construye una repregunta y una explicación tras los fallos", () => {
    const evaluation = evaluateAnswer("El miedo.", question);
    const reprompt = buildReprompt(question, evaluation);
    const explanation = buildExplanation(question);

    expect(reprompt.text.length).toBeGreaterThan(10);
    expect(explanation.citation.quote).toBe(question.citation.quote);
    expect(shouldExplain(2)).toBe(false);
    expect(shouldExplain(3)).toBe(true);
  });
});

describe("academia: SM-2 y lagunas", () => {
  const [concept] = extractConcepts(DOC, { now: NOW });
  const question = buildQuestion(concept!, DOC, { now: NOW })!;
  const start = new Date(NOW);

  it("programa repasos crecientes con calidad alta", () => {
    const first = scheduleReview(question.id, undefined, 5, start);
    const second = scheduleReview(question.id, first, 5, new Date(first.dueAt));
    const third = scheduleReview(question.id, second, 5, new Date(second.dueAt));

    expect(first.intervalDays).toBe(1);
    expect(second.intervalDays).toBe(6);
    expect(third.intervalDays).toBeGreaterThan(6);
    expect(third.repetitions).toBe(3);
  });

  it("reinicia el intervalo y cuenta el lapso con calidad baja", () => {
    const previous: ReviewState = {
      questionId: question.id,
      ease: 2.5,
      intervalDays: 6,
      repetitions: 2,
      dueAt: NOW,
      lastReviewedAt: NOW,
      lapses: 0,
    };
    const failed = scheduleReview(question.id, previous, 1, start);

    expect(failed.repetitions).toBe(0);
    expect(failed.intervalDays).toBe(1);
    expect(failed.lapses).toBe(1);
  });

  it("actualiza y prioriza el perfil de lagunas", () => {
    const incorrect = evaluateAnswer("La libertad es una virtud.", question);
    const firstGap = updateGapProfile(undefined, question, incorrect, start);
    const secondGap = updateGapProfile(
      firstGap,
      question,
      evaluateAnswer("El miedo a la autoridad.", question),
      start,
    );

    expect(firstGap.failures).toBe(1);
    expect(firstGap.priority).toBeGreaterThan(0);
    expect(secondGap.attempts).toBe(2);
    expect(rankGaps([secondGap, firstGap])[0]?.priority).toBeGreaterThanOrEqual(
      rankGaps([secondGap, firstGap])[1]?.priority ?? 0,
    );
  });
});

describe("academia: sesiones", () => {
  it("registra intentos y calcula el progreso", () => {
    const [concept] = extractConcepts(DOC, { now: NOW });
    const question = buildQuestion(concept!, DOC, { now: NOW })!;
    const session = createStudySession("session-1", [question.id], new Date(NOW));
    const evaluation = evaluateAnswer(
      "El miedo a la autoridad organiza la obediencia y hace que se evite el castigo.",
      question,
    );
    const updated = recordSessionAttempt(session, question.id, evaluation);

    expect(updated.attempts).toBe(1);
    expect(updated.correct).toBe(1);
    expect(sessionProgress(updated, 2)).toBe(50);
  });
});
