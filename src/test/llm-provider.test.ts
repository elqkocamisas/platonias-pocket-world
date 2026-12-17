import { afterEach, describe, expect, it, vi } from "vitest";

import { LlmProviderError } from "@/lib/llm/errors";
import { callProvider, providerStatus, readProviderConfig } from "@/lib/llm/provider.server";
import { CONSENT_VERSION, PROMPT_VERSION, type LlmGatewayRequest } from "@/lib/llm/types";

const request: LlmGatewayRequest = {
  task: "concept-extraction",
  documentId: "doc-a",
  consentVersion: CONSENT_VERSION,
  source: "El miedo a la autoridad organiza la obediencia.",
};

const validData = {
  concepts: [
    {
      label: "Miedo",
      definition: "Organiza la obediencia.",
      keywords: ["miedo"],
      importance: 2,
      citation: "El miedo a la autoridad organiza la obediencia.",
    },
  ],
};

function setEnv() {
  process.env["LLM_API_KEY"] = "test-key";
  process.env["LLM_BASE_URL"] = "https://provider.test/v1";
  process.env["LLM_MODEL"] = "model-a";
  process.env["LLM_MODELS"] = "model-b,model-c";
}

function response(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers });
}

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env["LLM_API_KEY"];
  delete process.env["LLM_BASE_URL"];
  delete process.env["LLM_MODEL"];
  delete process.env["LLM_MODELS"];
  delete process.env["LLM_TIMEOUT_MS"];
});

describe("proveedor HTTP compatible con OpenAI", () => {
  it("usa la IA integrada cuando no hay configuración externa", () => {
    expect(readProviderConfig()).toEqual({
      kind: "lovable",
      models: ["openai/gpt-6-astra"],
    });
    expect(providerStatus()).toEqual({
      configured: true,
      modelCount: 1,
      model: "openai/gpt-6-astra",
    });
  });

  it("rota de modelo ante 429 y devuelve el JSON válido", async () => {
    setEnv();
    const models: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        const body = JSON.parse(String(init.body)) as { model: string };
        models.push(body.model);
        if (body.model === "model-a") return response("rate limited", 429, { "retry-after": "2" });
        return response({ choices: [{ message: { content: JSON.stringify(validData) } }] });
      }),
    );

    const result = await callProvider(request);
    expect(result.ok).toBe(true);
    expect(result).toMatchObject({ model: "model-b", promptVersion: PROMPT_VERSION });
    expect(models).toEqual(["model-a", "model-b"]);
  });

  it("rota de modelo retirado", async () => {
    setEnv();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        const body = JSON.parse(String(init.body)) as { model: string };
        if (body.model === "model-a") return response("model not found", 404);
        return response({ choices: [{ message: { content: JSON.stringify(validData) } }] });
      }),
    );

    const result = await callProvider(request);
    expect(result).toMatchObject({ ok: true, model: "model-b" });
  });

  it("devuelve cuota-proveedor si todos los modelos reciben 429", async () => {
    setEnv();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => response("rate limited", 429, { "retry-after": "3" })),
    );

    await expect(callProvider(request)).rejects.toMatchObject({
      code: "cuota-proveedor",
      retryAfterMs: 3_000,
    });
  });

  it("rechaza JSON inválido del proveedor", async () => {
    setEnv();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => response({ choices: [{ message: { content: "no es json" } }] })),
    );

    await expect(callProvider(request)).rejects.toBeInstanceOf(LlmProviderError);
  });

  it("marca credencial rechazada como proveedor-ausente", async () => {
    setEnv();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => response("unauthorized", 401)),
    );

    await expect(callProvider(request)).rejects.toMatchObject({ code: "proveedor-ausente" });
  });
});
