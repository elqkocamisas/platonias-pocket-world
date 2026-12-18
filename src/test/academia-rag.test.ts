import { describe, expect, it } from "vitest";

import { ACADEMY_COURSES } from "@/lib/academia/catalog";
import { evaluateLesson } from "@/lib/academia/progress";
import {
  citationsFromHits,
  groundedLessonPrompt,
  groundingTermsFromHits,
  retrieveLessonContext,
} from "@/lib/academia/rag";
import { buildIndex, chunkText, type RagDocument } from "@/lib/rag";

const LESSON = ACADEMY_COURSES[0]!.lessons[0]!;

function makeDocument(text: string): RagDocument {
  const id = "doc-miedo";
  return {
    id,
    name: "Sobre el miedo",
    kind: "texto",
    size: text.length,
    chars: text.length,
    addedAt: "2026-01-01T00:00:00.000Z",
    active: true,
    chunks: chunkText(text).map((piece, index) => ({
      id: `${id}:${index}`,
      docId: id,
      docName: "Sobre el miedo",
      index,
      text: piece,
    })),
  };
}

const DOCUMENT = makeDocument(
  "El miedo a la autoridad organiza la obediencia. Una situación concreta muestra quién evita el castigo porque teme la norma. El ejemplo enseña el mecanismo y su consecuencia.",
);
const INDEX = buildIndex([DOCUMENT]);

describe("academia: RAG sobre fuentes subidas", () => {
  it("recupera pasajes para el módulo y conserva la cita", () => {
    const hits = retrieveLessonContext(INDEX, LESSON);
    expect(hits.length).toBeGreaterThan(0);

    const citations = citationsFromHits(hits, LESSON);
    expect(citations[0]?.docName).toBe("Sobre el miedo");
    expect(citations[0]?.quote.length).toBeGreaterThan(10);
    expect(groundedLessonPrompt(LESSON, citations)).toContain("Sobre el miedo");
  });

  it("extrae términos del pasaje que no están en el rubric", () => {
    const terms = groundingTermsFromHits(retrieveLessonContext(INDEX, LESSON), LESSON);
    expect(terms).toContain("miedo");
    expect(terms).toContain("autoridad");
    expect(terms.some((term) => LESSON.rubric.includes(term))).toBe(false);
  });

  it("exige conectar la respuesta con el pasaje cuando el RAG está activo", () => {
    const terms = groundingTermsFromHits(retrieveLessonContext(INDEX, LESSON), LESSON);
    const rubricOnly = `${LESSON.rubric.join(" ")} ${"contexto ".repeat(LESSON.minWords)}`;
    const grounded = `${rubricOnly} El miedo y la autoridad organizan la obediencia y el castigo.`;

    const withoutSource = evaluateLesson(LESSON, rubricOnly, { terms, source: "Sobre el miedo" });
    const withSource = evaluateLesson(LESSON, grounded, { terms, source: "Sobre el miedo" });

    expect(withoutSource.verdict).toBe("partial");
    expect(withoutSource.feedback).toContain("Sobre el miedo");
    expect(withSource.verdict).toBe("correct");
    expect(withSource.groundingMatched.length).toBeGreaterThan(0);
  });

  it("mantiene la evaluación general cuando no hay fuentes", () => {
    const answer = `${LESSON.rubric.join(" ")} ${"contexto ".repeat(LESSON.minWords)}`;
    const evaluation = evaluateLesson(LESSON, answer);
    expect(evaluation.verdict).toBe("correct");
    expect(evaluation.score).toBe(100);
    expect(evaluation.grounded).toBe(false);
  });
});
