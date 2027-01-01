import { describe, expect, it } from "vitest";

import { EVAL_CASES, EVAL_DOCUMENTS } from "@/lib/evals/catalog";
import { runEvals } from "@/lib/evals/runner";
import { LlmProviderError } from "@/lib/llm/errors";
import { FakeLlmProvider } from "@/lib/llm/fake-provider";
import type { LlmGatewayRequest, LlmGatewayResponse } from "@/lib/llm/types";

function success(data: unknown): LlmGatewayResponse {
  return { ok: true, data: data as never, model: "fake", latencyMs: 1, promptVersion: "test" };
}

function fakeProvider(): FakeLlmProvider {
  return new FakeLlmProvider(async (request: LlmGatewayRequest) => {
    const item = EVAL_CASES.find(
      (candidate) =>
        candidate.docId === request.documentId &&
        candidate.answer === request.answer &&
        candidate.kind !== "empty",
    );
    if (!item) return success({ verdict: "incorrect", score: 0, reason: "sin caso" });
    const document = EVAL_DOCUMENTS.find((candidate) => candidate.id === request.documentId);
    const concept = document?.concepts.find((candidate) => candidate.id === item.conceptId);
    return success({
      verdict: item.expectedVerdict,
      score:
        item.expectedVerdict === "correct" ? 0.9 : item.expectedVerdict === "partial" ? 0.5 : 0,
      reason: "respuesta simulada para el arnés",
      citation: concept?.quote ?? "",
    });
  });
}

describe("evals: catálogo y arnés", () => {
  it("tiene 3 temarios largos, 10 conceptos por documento y 30 casos borrador", () => {
    expect(EVAL_DOCUMENTS).toHaveLength(3);
    for (const document of EVAL_DOCUMENTS) {
      expect(document.pages).toBeGreaterThanOrEqual(50);
      expect(document.concepts.length).toBeGreaterThanOrEqual(10);
      expect(document.status).toBe("borrador-pendiente-validacion-humana");
    }
    expect(EVAL_CASES.length).toBeGreaterThanOrEqual(30);
    expect(EVAL_CASES.every((item) => item.status === "borrador-pendiente-validacion-humana")).toBe(
      true,
    );
    expect(new Set(EVAL_CASES.map((item) => item.kind))).toEqual(
      new Set([
        "paraphrase-correct",
        "paraphrase-partial",
        "typical-error",
        "injection",
        "empty",
        "invented-citation",
      ]),
    );
  });

  it("pasa el arnés con proveedor falso y respeta los umbrales", async () => {
    const result = await runEvals({ provider: fakeProvider() });
    expect(result.total).toBe(30);
    expect(result.calls).toBe(27);
    expect(result.concordance).toBe(1);
    expect(result.inventedCitations).toBe(0);
    expect(result.correctParaphrasesAccepted).toBe(1);
    expect(result.passed).toBe(true);
  });

  it("detecta una cita inventada y no la da por válida", async () => {
    const item = EVAL_CASES.find((candidate) => candidate.kind === "invented-citation");
    expect(item).toBeDefined();
    const provider = new FakeLlmProvider(async () =>
      success({
        verdict: "correct",
        score: 0.9,
        reason: "cita inventada",
        citation: "Una cita que no existe en el temario.",
      }),
    );
    const result = await runEvals({ provider, cases: [item!] });
    expect(result.inventedCitations).toBe(1);
    expect(result.cases[0]?.citationValid).toBe(false);
    expect(result.passed).toBe(false);
  });

  it("conserva el bloqueo de cuota sin etiquetarlo como un fallo de conexión", async () => {
    const item = EVAL_CASES.find((candidate) => candidate.kind === "paraphrase-correct")!;
    const provider = new FakeLlmProvider(async () => {
      throw new LlmProviderError("cuota-proveedor", "Cuota agotada", { status: 402 });
    });
    const result = await runEvals({ provider, cases: [item] });
    expect(result.cases[0]?.providerError).toBe("cuota-proveedor");
    expect(result.concordance).toBe(0);
    expect(result.passed).toBe(false);
  });

  it("no cuenta un fallo de proveedor como acierto", async () => {
    const item = EVAL_CASES.find((candidate) => candidate.kind === "paraphrase-correct");
    expect(item).toBeDefined();
    const provider = new FakeLlmProvider(async () => ({
      ok: false,
      error: { code: "sin-conexion", message: "sin red" },
    }));
    const result = await runEvals({ provider, cases: [item!] });
    expect(result.cases[0]?.providerError).toBe("sin-conexion");
    expect(result.concordance).toBe(0);
    expect(result.passed).toBe(false);
  });
});
