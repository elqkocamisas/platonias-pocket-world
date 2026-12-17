import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";

import { LlmProviderError } from "./errors";
import { buildPrompt } from "./prompts";
import { DEFAULT_MAX_MODELS, DEFAULT_TIMEOUT_MS, clampPositiveInt } from "./limits";
import {
  PROMPT_VERSION,
  type JsonValue,
  type LlmGatewayRequest,
  type LlmGatewayResponse,
} from "./types";

const LOVABLE_MODEL = "openai/gpt-6-astra";

type ExternalProviderConfig = {
  kind: "external";
  apiKey: string;
  baseUrl: string;
  models: string[];
  timeoutMs: number;
};

type ProviderConfig =
  | ExternalProviderConfig
  | { kind: "lovable"; models: [typeof LOVABLE_MODEL] };

function env(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim().length > 0 ? value.trim() : undefined;
}

export function readProviderConfig(): ProviderConfig | null {
  const apiKey = env("LLM_API_KEY");
  const baseUrl = env("LLM_BASE_URL");
  const primary = env("LLM_MODEL");
  const rotating = (env("LLM_MODELS") ?? "")
    .split(",")
    .map((model) => model.trim())
    .filter(Boolean);
  const hasExternalConfig = Boolean(apiKey || baseUrl || primary || rotating.length > 0);

  if (!hasExternalConfig) return { kind: "lovable", models: [LOVABLE_MODEL] };
  if (!apiKey || !baseUrl) return null;

  const models = [...new Set([...(primary ? [primary] : []), ...rotating])].slice(
    0,
    DEFAULT_MAX_MODELS,
  );
  if (models.length === 0) return null;

  return {
    kind: "external",
    apiKey,
    baseUrl: baseUrl.replace(/\/+$/, ""),
    models,
    timeoutMs: clampPositiveInt(env("LLM_TIMEOUT_MS"), DEFAULT_TIMEOUT_MS, 120_000),
  };
}

export function providerStatus(): {
  configured: boolean;
  modelCount: number;
  model: string | null;
} {
  const config = readProviderConfig();
  return {
    configured: config !== null,
    modelCount: config?.models.length ?? 0,
    model: config?.models[0] ?? null,
  };
}

function retryAfterMs(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number.parseInt(value, 10);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.min(seconds * 1_000, 60_000);
  const date = Date.parse(value);
  if (Number.isFinite(date)) return Math.max(0, Math.min(date - Date.now(), 60_000));
  return undefined;
}

function textOfContent(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part && typeof part.text === "string") {
          return part.text;
        }
        return "";
      })
      .join("");
  }
  return "";
}

function parseJsonContent(content: string): unknown {
  const cleaned = content
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    throw new LlmProviderError("respuesta-invalida", "El proveedor no devolvió JSON válido.");
  }
}

function isRetiredModel(status: number, body: string): boolean {
  if (status === 404) return true;
  return /model.*(not found|retired|deprecated|unavailable|does not exist)/i.test(body);
}

async function requestModel(
  config: ExternalProviderConfig,
  model: string,
  request: LlmGatewayRequest,
): Promise<LlmGatewayResponse> {
  const prompt = buildPrompt(request);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  const startedAt = Date.now();

  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: prompt.system },
          { role: "user", content: prompt.user },
        ],
        temperature: 0.2,
        max_tokens: 1_200,
        response_format: { type: "json_object" },
      }),
      signal: controller.signal,
    });

    const body = await response.text();
    if (response.status === 429) {
      const retry = retryAfterMs(response.headers.get("retry-after"));
      throw new LlmProviderError("cuota-proveedor", "El proveedor ha limitado las peticiones.", {
        status: 429,
        ...(retry === undefined ? {} : { retryAfterMs: retry }),
      });
    }
    if (isRetiredModel(response.status, body)) {
      throw new LlmProviderError("modelo-retirado", "Modelo retirado o no disponible.", {
        status: response.status,
      });
    }
    if (response.status === 401 || response.status === 403) {
      throw new LlmProviderError("proveedor-ausente", "El proveedor rechazó la credencial.", {
        status: response.status,
      });
    }
    if (!response.ok) {
      throw new LlmProviderError("proveedor-ausente", "El proveedor no está disponible.", {
        status: response.status,
      });
    }

    const payload = JSON.parse(body) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const content = textOfContent(payload.choices?.[0]?.message?.content);
    if (!content) throw new LlmProviderError("respuesta-invalida", "La respuesta está vacía.");

    return {
      ok: true,
      data: parseJsonContent(content) as JsonValue,
      model,
      latencyMs: Math.max(0, Date.now() - startedAt),
      promptVersion: PROMPT_VERSION,
    };
  } catch (error) {
    if (error instanceof LlmProviderError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new LlmProviderError("sin-conexion", "El proveedor tardó demasiado.", { status: 408 });
    }
    throw new LlmProviderError("sin-conexion", "No se pudo conectar con el proveedor.");
  } finally {
    clearTimeout(timer);
  }
}

function mapIntegratedError(error: unknown): LlmProviderError {
  if (error instanceof LlmProviderError) return error;
  if (error instanceof GatewayError) {
    const details = {
      ...(error.httpStatus === undefined ? {} : { status: error.httpStatus }),
    };
    if (error.code === "rate_limited" || error.code === "payment_required") {
      return new LlmProviderError("cuota-proveedor", "La IA integrada ha alcanzado su límite.", details);
    }
    if (
      error.code === "configuration_error" ||
      error.code === "authentication_error" ||
      error.code === "permission_denied" ||
      error.code === "request_rejected"
    ) {
      return new LlmProviderError("proveedor-ausente", "La IA integrada no está disponible.", details);
    }
    if (error.code === "invalid_response") {
      return new LlmProviderError("respuesta-invalida", "La IA integrada devolvió una respuesta inválida.", details);
    }
    return new LlmProviderError("sin-conexion", "No se pudo completar la respuesta de IA integrada.", details);
  }
  return new LlmProviderError("sin-conexion", "No se pudo conectar con la IA integrada.");
}

async function requestIntegratedModel(request: LlmGatewayRequest): Promise<LlmGatewayResponse> {
  const prompt = buildPrompt(request);
  const startedAt = Date.now();
  try {
    const stream = await streamResponse({
      model: LOVABLE_MODEL,
      instructions: prompt.system,
      input: [
        {
          role: "user",
          content: `${prompt.user}\n\nDevuelve exclusivamente un objeto JSON válido.`,
        },
      ],
      text: { format: { type: "json_object" } },
      max_output_tokens: 1_200,
    });
    let content = "";
    let refused = false;
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") content += event.delta;
      if (event.type === "response.refusal.delta") refused = true;
      if (event.type === "response.failed" || event.type === "response.incomplete") {
        throw new LlmProviderError("respuesta-invalida", "La IA integrada no completó el JSON.");
      }
    }
    if (refused) {
      throw new LlmProviderError("respuesta-invalida", "La IA integrada rechazó la solicitud.");
    }
    if (!content) throw new LlmProviderError("respuesta-invalida", "La respuesta está vacía.");
    return {
      ok: true,
      data: parseJsonContent(content) as JsonValue,
      model: LOVABLE_MODEL,
      latencyMs: Math.max(0, Date.now() - startedAt),
      promptVersion: PROMPT_VERSION,
    };
  } catch (error) {
    throw mapIntegratedError(error);
  }
}

export async function callProvider(request: LlmGatewayRequest): Promise<LlmGatewayResponse> {
  const config = readProviderConfig();
  if (!config)
    throw new LlmProviderError("proveedor-ausente", "La IA semántica no está configurada.");
  if (config.kind === "lovable") return requestIntegratedModel(request);

  let lastQuota: LlmProviderError | undefined;
  let lastRetired: LlmProviderError | undefined;

  for (const model of config.models) {
    try {
      return await requestModel(config, model, request);
    } catch (error) {
      if (!(error instanceof LlmProviderError)) throw error;
      if (error.code === "cuota-proveedor") {
        lastQuota = error;
        continue;
      }
      if (error.code === "modelo-retirado") {
        lastRetired = error;
        continue;
      }
      throw error;
    }
  }

  if (lastQuota) throw lastQuota;
  if (lastRetired) throw lastRetired;
  throw new LlmProviderError("proveedor-ausente", "No hay modelos configurados.");
}
