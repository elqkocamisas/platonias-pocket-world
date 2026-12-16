import { describe, expect, it } from "vitest";

import type { StudyQuestion } from "@/lib/academy/types";
import { mergeStudyQuestions } from "@/lib/semantics/adapter";

const BASE: StudyQuestion = {
  id: "q1",
  conceptId: "c1",
  conceptLabel: "Miedo y autoridad",
  docId: "doc-1",
  docName: "Sobre el miedo",
  prompt: "Pregunta local",
  citation: { docId: "doc-1", docName: "Sobre el miedo", quote: "El miedo organiza.", score: 1 },
  referenceTerms: ["miedo"],
  sourceChunkId: "doc-1:0",
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("adaptador semántico", () => {
  it("fusiona preguntas locales y semánticas sin duplicar y prioriza la semántica", () => {
    const local = { ...BASE, prompt: "Pregunta local" };
    const semantic = { ...BASE, prompt: "Pregunta semántica" };

    const merged = mergeStudyQuestions([local], [semantic]);

    expect(merged).toHaveLength(1);
    expect(merged[0]?.prompt).toBe("Pregunta semántica");
  });

  it("conserva preguntas locales que no tienen equivalente semántico", () => {
    const local = { ...BASE, id: "local-1" };
    const semantic = { ...BASE, id: "semantic-1" };

    expect(mergeStudyQuestions([local], [semantic]).map((item) => item.id)).toEqual([
      "local-1",
      "semantic-1",
    ]);
  });
});
