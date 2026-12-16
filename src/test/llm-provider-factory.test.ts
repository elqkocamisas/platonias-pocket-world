import { describe, expect, it } from "vitest";

import { LlmProviderError } from "@/lib/llm/errors";
import { createLlmProvider } from "@/lib/llm/create-provider";
import { CONSENT_VERSION, type LlmGatewayRequest, type LlmGatewayResponse } from "@/lib/llm/types";

const request: LlmGatewayRequest = {
  task: "concept-extraction",
  documentId: "doc-1",
  consentVersion: CONSENT_VERSION,
  source: "El miedo organiza la obediencia.",
};

function success(): LlmGatewayResponse {
  return {
    ok: true,
    data: { concepts: [] },
    model: "fake",
    latencyMs: 1,
    promptVersion: "test",
  };
}

describe("fábrica de proveedor LLM", () => {
  it("reintenta una caída transitoria y devuelve el resultado", async () => {
    let calls = 0;
    const provider = createLlmProvider(async () => {
      calls += 1;
      if (calls === 1) {
        return { ok: false, error: { code: "sin-conexion", message: "sin red" } };
      }
      return success();
    });

    const result = await provider.complete(request);
    expect(result.ok).toBe(true);
    expect(calls).toBe(2);
  });

  it("abre el circuito tras fallos repetidos y deja de llamar al transporte", async () => {
    let calls = 0;
    const provider = createLlmProvider(async () => {
      calls += 1;
      throw new Error("sin red");
    });

    const first = await provider.complete(request);
    expect(first.ok).toBe(false);
    await expect(provider.complete(request)).rejects.toBeInstanceOf(LlmProviderError);
    await expect(provider.complete(request)).rejects.toBeInstanceOf(LlmProviderError);
    expect(calls).toBe(3);
  });
});
