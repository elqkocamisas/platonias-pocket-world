import { describe, expect, it, vi } from "vitest";

import { LlmProviderError } from "@/lib/llm/errors";
import { FakeLlmProvider } from "@/lib/llm/fake-provider";
import { withLocalFallback } from "@/lib/llm/fallback";
import { runLlmGateway, type GatewayDeps } from "@/lib/llm/gateway-core";
import {
  CONSENT_VERSION,
  PROMPT_VERSION,
  type LlmGatewayRequest,
  type LlmGatewayResponse,
  type LlmLogEvent,
} from "@/lib/llm/types";

const SOURCE = "El miedo a la autoridad organiza la obediencia.";

const request: LlmGatewayRequest = {
  task: "concept-extraction",
  documentId: "doc-a",
  consentVersion: CONSENT_VERSION,
  source: SOURCE,
};

const validData = {
  concepts: [
    {
      label: "Miedo y autoridad",
      definition: "El miedo organiza la obediencia.",
      keywords: ["miedo", "autoridad"],
      importance: 2,
      citation: SOURCE,
    },
  ],
};

function success(data: unknown = validData): LlmGatewayResponse {
  return {
    ok: true,
    data: data as never,
    model: "fake-model",
    latencyMs: 4,
    promptVersion: PROMPT_VERSION,
  };
}

function deps(overrides: Partial<GatewayDeps> = {}): GatewayDeps {
  return {
    session: { userId: "user-1" },
    provider: new FakeLlmProvider(async () => success()),
    hasConsent: async () => true,
    consumeQuota: async () => ({
      allowed: true,
      requests: 1,
      inputChars: SOURCE.length,
      resetAt: "2026-12-17T00:00:00.000Z",
    }),
    now: () => 10,
    ...overrides,
  };
}

describe("llm-gateway core", () => {
  it("degrada sin sesión sin llamar al proveedor", async () => {
    const fake = new FakeLlmProvider(async () => success());
    const result = await runLlmGateway(request, deps({ session: null, provider: fake }));
    expect(result).toMatchObject({ ok: false, error: { code: "sin-sesion" } });
    expect(fake.requests).toHaveLength(0);
  });

  it("degrada con sesión caducada", async () => {
    const result = await runLlmGateway(
      request,
      deps({ session: { userId: "user-1", expired: true } }),
    );
    expect(result).toMatchObject({ ok: false, error: { code: "sesion-caducada" } });
  });

  it("degrada si el proveedor no está configurado", async () => {
    const result = await runLlmGateway(request, deps({ provider: null }));
    expect(result).toMatchObject({ ok: false, error: { code: "proveedor-ausente" } });
  });

  it("no envía nada sin consentimiento del documento", async () => {
    const fake = new FakeLlmProvider(async () => success());
    const hasConsent = vi.fn(async () => false);
    const result = await runLlmGateway(request, deps({ provider: fake, hasConsent }));
    expect(result).toMatchObject({ ok: false, error: { code: "sin-consentimiento" } });
    expect(hasConsent).toHaveBeenCalledWith({
      userId: "user-1",
      documentId: "doc-a",
      consentVersion: CONSENT_VERSION,
    });
    expect(fake.requests).toHaveLength(0);
  });

  it("degrada por cuota diaria antes de llamar al proveedor", async () => {
    const fake = new FakeLlmProvider(async () => success());
    const result = await runLlmGateway(
      request,
      deps({
        provider: fake,
        consumeQuota: async () => ({ allowed: false, resetAt: "2026-12-17T00:00:00.000Z" }),
      }),
    );
    expect(result).toMatchObject({ ok: false, error: { code: "cuota-diaria" } });
    expect(fake.requests).toHaveLength(0);
  });

  it("mapea un fallo de la RPC de cuota a servicio-no-configurado", async () => {
    const fake = new FakeLlmProvider(async () => success());
    const result = await runLlmGateway(
      request,
      deps({
        provider: fake,
        consumeQuota: async () => {
          throw new Error("function missing");
        },
      }),
    );
    expect(result).toMatchObject({ ok: false, error: { code: "servicio-no-configurado" } });
    expect(fake.requests).toHaveLength(0);
  });

  it("mapea un fallo de red a sin-conexion", async () => {
    const fake = new FakeLlmProvider(async () => {
      throw new Error("fetch failed");
    });
    const result = await runLlmGateway(request, deps({ provider: fake }));
    expect(result).toMatchObject({ ok: false, error: { code: "sin-conexion" } });
  });

  it("mapea 429 del proveedor con Retry-After", async () => {
    const fake = new FakeLlmProvider(async () => {
      throw new LlmProviderError("cuota-proveedor", "rate limited", {
        status: 429,
        retryAfterMs: 1_500,
      });
    });
    const result = await runLlmGateway(request, deps({ provider: fake }));
    expect(result).toMatchObject({
      ok: false,
      error: { code: "cuota-proveedor", retryAfterMs: 1_500 },
    });
  });

  it("rechaza una respuesta estructurada inválida", async () => {
    const fake = new FakeLlmProvider(async () => success({ concepts: "no-es-un-array" }));
    const result = await runLlmGateway(request, deps({ provider: fake }));
    expect(result).toMatchObject({ ok: false, error: { code: "respuesta-invalida" } });
  });

  it("valida los límites de fuente y respuesta", async () => {
    const longSource = await runLlmGateway({ ...request, source: "x".repeat(12_001) }, deps());
    expect(longSource).toMatchObject({ ok: false, error: { code: "solicitud-invalida" } });

    const longAnswer = await runLlmGateway({ ...request, answer: "x".repeat(6_001) }, deps());
    expect(longAnswer).toMatchObject({ ok: false, error: { code: "solicitud-invalida" } });
  });

  it("devuelve el resultado válido y no registra contenido del usuario", async () => {
    const events: LlmLogEvent[] = [];
    const secretSource = "SECRETO-DEL-DOCUMENTO: el miedo organiza la obediencia.";
    const result = await runLlmGateway(
      { ...request, source: secretSource, answer: "RESPUESTA-PRIVADA" },
      deps({ logger: (event) => events.push(event) }),
    );
    expect(result.ok).toBe(true);
    expect(JSON.stringify(events)).not.toContain("SECRETO-DEL-DOCUMENTO");
    expect(JSON.stringify(events)).not.toContain("RESPUESTA-PRIVADA");
    expect(events[0]).toMatchObject({
      inputChars: secretSource.length + "RESPUESTA-PRIVADA".length,
    });
  });

  it("aísla el consentimiento por documento", async () => {
    const seen: string[] = [];
    const fake = new FakeLlmProvider(async () => success());
    const hasConsent = async (input: { documentId: string }) => {
      seen.push(input.documentId);
      return input.documentId === "doc-b";
    };
    const denied = await runLlmGateway(request, deps({ provider: fake, hasConsent }));
    expect(denied).toMatchObject({ ok: false, error: { code: "sin-consentimiento" } });

    const allowed = await runLlmGateway(
      { ...request, documentId: "doc-b" },
      deps({ provider: fake, hasConsent }),
    );
    expect(allowed.ok).toBe(true);
    expect(seen).toEqual(["doc-a", "doc-b"]);
  });

  it("usa el motor local cuando el remoto devuelve fallo", async () => {
    const remote = await withLocalFallback<unknown>({
      remote: async () => runLlmGateway(request, deps({ hasConsent: async () => false })),
      local: async () => "pregunta-local",
      isFailure: (value) =>
        Boolean(
          value &&
          typeof value === "object" &&
          "ok" in value &&
          (value as { ok?: unknown }).ok === false,
        ),
    });
    expect(remote.source).toBe("local");
    expect(remote.value).toBe("pregunta-local");
    expect(remote.error).toMatchObject({ error: { code: "sin-consentimiento" } });
  });
});
