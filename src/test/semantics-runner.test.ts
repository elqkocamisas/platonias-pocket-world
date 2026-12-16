import { beforeEach, describe, expect, it } from "vitest";

import { FakeLlmProvider } from "@/lib/llm/fake-provider";
import type { LlmGatewayRequest, LlmGatewayResponse } from "@/lib/llm/types";
import { chunkText, type RagDocument } from "@/lib/rag";
import { buildSemanticExplanation, evaluateSemanticAnswer } from "@/lib/semantics/evaluate";
import { runSemanticDocument } from "@/lib/semantics/runner";
import { sectionizeDocument } from "@/lib/semantics/sectioner";
import { loadSemanticData, resetSemanticStoreForTests } from "@/lib/semantics/store";
import type { SemanticQuestion } from "@/lib/semantics/types";

const SOURCE =
  "El miedo a la autoridad organiza la obediencia. Quien teme el castigo obedece sin preguntar y confunde la seguridad con la sumisión.";

function makeDocument(): RagDocument {
  const chunks = chunkText(SOURCE).map((text, index) => ({
    id: `doc-semantico:${index}`,
    docId: "doc-semantico",
    docName: "Sobre el miedo",
    index,
    text,
  }));
  return {
    id: "doc-semantico",
    name: "Sobre el miedo",
    kind: "texto",
    size: SOURCE.length,
    chars: SOURCE.length,
    addedAt: "2026-01-01T00:00:00.000Z",
    active: true,
    chunks,
  };
}

function success(data: unknown): LlmGatewayResponse {
  return { ok: true, data: data as never, model: "fake", latencyMs: 1, promptVersion: "test" };
}

function providerFor(
  conceptCitation = "El miedo a la autoridad organiza la obediencia.",
): FakeLlmProvider {
  return new FakeLlmProvider(async (request: LlmGatewayRequest) => {
    if (request.task === "concept-extraction") {
      return success({
        concepts: [
          {
            label: "Miedo y autoridad",
            definition: "El miedo convierte la obediencia en una respuesta automática.",
            keywords: ["miedo", "autoridad"],
            importance: 3,
            relations: [],
            citation: conceptCitation,
          },
        ],
      });
    }
    if (request.task === "question-generation") {
      return success({
        questions: [
          {
            prompt: "¿Qué organiza el miedo según el pasaje?",
            answer: "La obediencia.",
            citation: "El miedo a la autoridad organiza la obediencia.",
          },
        ],
      });
    }
    return success({});
  });
}

beforeEach(() => {
  resetSemanticStoreForTests();
});

describe("semántica: ejecución de documento", () => {
  it("extrae conceptos, genera preguntas y las persiste", async () => {
    const document = makeDocument();
    const sections = sectionizeDocument(document);
    const provider = providerFor();
    const result = await runSemanticDocument(document, sections, { provider });

    expect(result.concepts).toHaveLength(1);
    expect(result.questions).toHaveLength(1);
    expect(result.jobs.every((job) => job.status === "done")).toBe(true);
    expect(provider.requests.map((request) => request.task)).toEqual([
      "concept-extraction",
      "question-generation",
    ]);
    const stored = await loadSemanticData(document.id);
    expect(stored.concepts).toHaveLength(1);
    expect(stored.questions).toHaveLength(1);
  });

  it("descarta conceptos con citas inventadas y no genera preguntas sin conceptos", async () => {
    const document = makeDocument();
    const sections = sectionizeDocument(document);
    const result = await runSemanticDocument(document, sections, {
      provider: providerFor("Una cita que no está en el documento."),
    });

    expect(result.concepts).toHaveLength(0);
    expect(result.questions).toHaveLength(0);
    expect(result.jobs.every((job) => job.status === "failed")).toBe(true);
  });

  it("deja el trabajo reanudable tras una caída de red", async () => {
    const document = makeDocument();
    const sections = sectionizeDocument(document);
    const first = await runSemanticDocument(document, sections, {
      provider: new FakeLlmProvider(async () => ({
        ok: false,
        error: { code: "sin-conexion", message: "sin red" },
      })),
      now: () => new Date("2026-01-01T00:00:00.000Z"),
    });
    expect(first.calls).toBe(1);
    expect(first.jobs.some((job) => job.status === "queued")).toBe(true);

    const second = await runSemanticDocument(document, sections, {
      provider: providerFor(),
      now: () => new Date("2026-01-01T00:02:00.000Z"),
    });
    expect(second.jobs.every((job) => job.status === "done")).toBe(true);
    expect(second.questions).toHaveLength(1);
  });
});

describe("semántica: evaluación", () => {
  const question: SemanticQuestion = {
    id: "q1",
    docId: "doc-semantico",
    sectionId: "s1",
    sectionIndex: 0,
    conceptId: "c1",
    conceptLabel: "Miedo y autoridad",
    prompt: "¿Qué organiza el miedo?",
    answer: "La obediencia.",
    citation: { docId: "doc-semantico", docName: "Sobre el miedo", quote: SOURCE, score: 1 },
    sourceChunkId: "doc-semantico:0",
    engine: "semantic",
    createdAt: "2026-01-01T00:00:00.000Z",
  };

  it("acepta una evaluación con cita verificada", async () => {
    const provider = new FakeLlmProvider(async () =>
      success({
        verdict: "correct",
        score: 0.9,
        reason: "La respuesta recoge la idea central con otras palabras.",
        citation: "El miedo a la autoridad organiza la obediencia.",
      }),
    );
    const result = await evaluateSemanticAnswer(question, "El miedo hace obedecer.", provider);
    expect(result.engine).toBe("semantic");
    expect(result.verdict).toBe("correct");
    expect(result.citation?.quote).toContain("El miedo");
  });

  it("genera una explicación solo con citas verificadas", async () => {
    const provider = new FakeLlmProvider(async () =>
      success({
        explanation: "El pasaje conecta miedo, autoridad y obediencia.",
        citations: ["El miedo a la autoridad organiza la obediencia."],
      }),
    );
    const explanation = await buildSemanticExplanation(question, provider, SOURCE);
    expect(explanation.text).toContain("miedo");
    expect(explanation.citation.quote).toContain("El miedo");
  });

  it("vuelve al fallback local si la cita no se verifica", async () => {
    const provider = new FakeLlmProvider(async () =>
      success({
        verdict: "correct",
        score: 0.9,
        reason: "Inventada.",
        citation: "Una cita que no existe.",
      }),
    );
    const result = await evaluateSemanticAnswer(
      question,
      "El miedo hace obedecer.",
      provider,
      SOURCE,
      () => ({
        verdict: "partial",
        score: 0.5,
        reasoning: "Evaluación local.",
        matchedTerms: ["miedo"],
        missingTerms: [],
        coverage: 0.5,
        overlap: 0.2,
      }),
    );
    expect(result.engine).toBe("local");
    expect(result.reasoning).toBe("Evaluación local.");
  });
});
