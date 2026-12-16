import { describe, expect, it } from "vitest";

import { CircuitBreaker, CircuitBreakerProvider } from "@/lib/llm/circuit-breaker";
import { HttpLlmProvider } from "@/lib/llm/client-provider";
import { LlmProviderError, failure } from "@/lib/llm/errors";
import { FakeLlmProvider } from "@/lib/llm/fake-provider";
import { withLocalFallback } from "@/lib/llm/fallback";
import { withRetry } from "@/lib/llm/retry";
import {
  CONSENT_VERSION,
  PROMPT_VERSION,
  type LlmGatewayRequest,
  type LlmGatewayResponse,
} from "@/lib/llm/types";

const request: LlmGatewayRequest = {
  task: "concept-extraction",
  documentId: "doc-a",
  consentVersion: CONSENT_VERSION,
  source: "El miedo organiza la obediencia.",
};

function success(): LlmGatewayResponse {
  return {
    ok: true,
    data: {
      concepts: [
        {
          label: "Miedo",
          definition: "Organiza la obediencia.",
          keywords: ["miedo"],
          importance: 2,
          citation: "El miedo organiza la obediencia.",
        },
      ],
    },
    model: "fake",
    latencyMs: 1,
    promptVersion: PROMPT_VERSION,
  };
}

describe("cliente LLM", () => {
  it("reintenta una caída transitoria con backoff", async () => {
    const delays: number[] = [];
    let calls = 0;
    const result = await withRetry(
      async (): Promise<LlmGatewayResponse> => {
        calls += 1;
        return calls === 1 ? failure("sin-conexion") : success();
      },
      {
        attempts: 2,
        sleep: async (ms) => {
          delays.push(ms);
        },
      },
    );
    expect(result.ok).toBe(true);
    expect(calls).toBe(2);
    expect(delays).toEqual([350]);
  });

  it("respeta Retry-After en cuota del proveedor", async () => {
    const delays: number[] = [];
    let calls = 0;
    const result = await withRetry(
      async (): Promise<LlmGatewayResponse> => {
        calls += 1;
        return calls === 1 ? failure("cuota-proveedor", 1_200) : success();
      },
      {
        attempts: 2,
        sleep: async (ms) => {
          delays.push(ms);
        },
      },
    );
    expect(result.ok).toBe(true);
    expect(delays).toEqual([1_200]);
  });

  it("no reintenta una respuesta inválida", async () => {
    let calls = 0;
    const result = await withRetry(
      async (): Promise<LlmGatewayResponse> => {
        calls += 1;
        return failure("respuesta-invalida");
      },
      { attempts: 3, sleep: async () => {} },
    );
    expect(result).toMatchObject({ ok: false, error: { code: "respuesta-invalida" } });
    expect(calls).toBe(1);
  });

  it("abre el circuito y lo cierra tras una recuperación", async () => {
    let fail = true;
    let now = 0;
    const breaker = new CircuitBreaker({ failureThreshold: 2, cooldownMs: 100, now: () => now });
    const inner = new FakeLlmProvider(async () => (fail ? failure("sin-conexion") : success()));
    const provider = new CircuitBreakerProvider(inner, breaker);

    await provider.complete(request);
    await provider.complete(request);
    expect(breaker.state).toBe("open");
    await expect(provider.complete(request)).rejects.toBeInstanceOf(LlmProviderError);

    now = 101;
    fail = false;
    const recovered = await provider.complete(request);
    expect(recovered.ok).toBe(true);
    expect(breaker.state).toBe("closed");
  });

  it("mapea un 401 del caller a sesión caducada", async () => {
    const provider = new HttpLlmProvider(async () => {
      throw new Error("401 Unauthorized");
    });
    const result = await provider.complete(request);
    expect(result).toMatchObject({ ok: false, error: { code: "sesion-caducada" } });
  });

  it("cae al local si el remoto lanza o devuelve fallo", async () => {
    const thrown = await withLocalFallback<unknown>({
      remote: async () => {
        throw new Error("offline");
      },
      local: async () => "local",
    });
    expect(thrown.source).toBe("local");

    const returned = await withLocalFallback<unknown>({
      remote: async () => failure("cuota-diaria"),
      local: async () => "local",
      isFailure: (value) =>
        Boolean(
          value &&
          typeof value === "object" &&
          "ok" in value &&
          (value as { ok?: unknown }).ok === false,
        ),
    });
    expect(returned.source).toBe("local");
    expect(returned.error).toMatchObject({ error: { code: "cuota-diaria" } });
  });

  it("mantiene el motivo visible en cada fallo", async () => {
    const codes = [
      "sin-sesion",
      "sesion-caducada",
      "sin-conexion",
      "cuota-proveedor",
      "cuota-diaria",
      "respuesta-invalida",
      "proveedor-ausente",
      "sin-consentimiento",
    ] as const;
    for (const code of codes) {
      const result = failure(code);
      expect(result.error.code).toBe(code);
      expect(result.error.message.length).toBeGreaterThan(10);
    }
  });

  it("registra la petición del proveedor falso", async () => {
    const fake = new FakeLlmProvider(async () => success());
    await fake.complete(request);
    expect(fake.requests).toEqual([request]);
  });

  it("no deja que un fallo del proveedor falso aborte el fallback", async () => {
    const fake = new FakeLlmProvider(async () => {
      throw new LlmProviderError("sin-conexion", "offline");
    });
    const result = await withLocalFallback<unknown>({
      remote: () => fake.complete(request),
      local: async () => "pregunta-local",
    });
    expect(result.source).toBe("local");
    expect(result.value).toBe("pregunta-local");
  });

  it("respeta el orden de llamadas del proveedor falso", async () => {
    const fake = FakeLlmProvider.fromResponses([failure("sin-conexion"), success()]);
    expect((await fake.complete(request)).ok).toBe(false);
    expect((await fake.complete(request)).ok).toBe(true);
    expect(fake.requests).toHaveLength(2);
  });

  it("no expone contenido en el mapeo de errores", async () => {
    const result = await new HttpLlmProvider(async () => {
      throw new Error("401 Unauthorized: SECRETO");
    }).complete(request);
    expect(JSON.stringify(result)).not.toContain("SECRETO");
  });

  it("mantiene el circuito cerrado con respuestas válidas", async () => {
    const breaker = new CircuitBreaker({ failureThreshold: 2 });
    const provider = new CircuitBreakerProvider(
      new FakeLlmProvider(async () => success()),
      breaker,
    );
    await provider.complete(request);
    expect(breaker.state).toBe("closed");
  });

  it("no reintenta errores no transitorios", async () => {
    let calls = 0;
    await withRetry(
      async (): Promise<LlmGatewayResponse> => {
        calls += 1;
        throw new LlmProviderError("respuesta-invalida", "bad");
      },
      { attempts: 3, sleep: async () => {} },
    ).catch(() => undefined);
    expect(calls).toBe(1);
  });

  it("mantiene el origen remoto cuando no hay fallo", async () => {
    const result = await withLocalFallback<unknown>({
      remote: async () => success(),
      local: async () => "local",
    });
    expect(result.source).toBe("remote");
  });
});
