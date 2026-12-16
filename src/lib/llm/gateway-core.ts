import { failure, isLlmProviderError, toFailure } from "./errors";
import { validateGatewayRequest } from "./limits";
import { validateTaskData } from "./schemas";
import {
  PROMPT_VERSION,
  type LlmGatewayRequest,
  type LlmGatewayResponse,
  type LlmLogEvent,
  type LlmQuotaResult,
} from "./types";
import type { LlmProvider } from "./provider";

export type GatewaySession = { userId: string; expired?: boolean } | null;

export type GatewayDeps = {
  session: GatewaySession;
  provider: LlmProvider | null;
  hasConsent: (input: {
    userId: string;
    documentId: string;
    consentVersion: string;
  }) => Promise<boolean>;
  consumeQuota: (input: {
    userId: string;
    requests: number;
    inputChars: number;
  }) => Promise<LlmQuotaResult>;
  logger?: (event: LlmLogEvent) => void;
  now?: () => number;
};

function log(deps: GatewayDeps, event: LlmLogEvent): void {
  deps.logger?.(event);
}

export async function runLlmGateway(
  input: unknown,
  deps: GatewayDeps,
): Promise<LlmGatewayResponse> {
  if (!deps.session) {
    log(deps, { code: "sin-sesion", inputChars: 0, answerChars: 0 });
    return failure("sin-sesion");
  }
  if (deps.session.expired) {
    log(deps, { code: "sesion-caducada", inputChars: 0, answerChars: 0 });
    return failure("sesion-caducada");
  }

  const validation = validateGatewayRequest(input);
  if (!validation.ok) {
    log(deps, { code: "solicitud-invalida", inputChars: 0, answerChars: 0 });
    return failure("solicitud-invalida");
  }
  const request: LlmGatewayRequest = validation.request;
  const inputChars =
    request.source.length + (request.focus?.length ?? 0) + (request.answer?.length ?? 0);

  if (!deps.provider) {
    log(deps, { code: "proveedor-ausente", inputChars, answerChars: request.answer?.length ?? 0 });
    return failure("proveedor-ausente");
  }

  let consented = false;
  try {
    consented = await deps.hasConsent({
      userId: deps.session.userId,
      documentId: request.documentId,
      consentVersion: request.consentVersion,
    });
  } catch {
    consented = false;
  }
  if (!consented) {
    log(deps, { code: "sin-consentimiento", inputChars, answerChars: request.answer?.length ?? 0 });
    return failure("sin-consentimiento");
  }

  let quota: LlmQuotaResult;
  try {
    quota = await deps.consumeQuota({
      userId: deps.session.userId,
      requests: 1,
      inputChars,
    });
  } catch {
    log(deps, {
      code: "servicio-no-configurado",
      inputChars,
      answerChars: request.answer?.length ?? 0,
    });
    return failure("servicio-no-configurado");
  }
  if (!quota.allowed) {
    log(deps, { code: "cuota-diaria", inputChars, answerChars: request.answer?.length ?? 0 });
    return failure("cuota-diaria");
  }

  const startedAt = (deps.now ?? Date.now)();
  try {
    const response = await deps.provider.complete(request);
    const latencyMs = Math.max(0, (deps.now ?? Date.now)() - startedAt);
    if (!response.ok) {
      log(deps, {
        code: response.error.code,
        latencyMs,
        inputChars,
        answerChars: request.answer?.length ?? 0,
      });
      return response;
    }

    const checked = validateTaskData(request.task, response.data);
    if (!checked.ok) {
      log(deps, {
        code: "respuesta-invalida",
        model: response.model,
        latencyMs,
        inputChars,
        answerChars: request.answer?.length ?? 0,
      });
      return failure("respuesta-invalida");
    }

    log(deps, {
      model: response.model,
      latencyMs,
      inputChars,
      answerChars: request.answer?.length ?? 0,
    });
    return {
      ok: true,
      data: checked.data,
      model: response.model,
      latencyMs,
      promptVersion: response.promptVersion || PROMPT_VERSION,
    };
  } catch (error) {
    const mapped = isLlmProviderError(error) ? toFailure(error) : failure("sin-conexion");
    const status = isLlmProviderError(error) ? error.status : undefined;
    log(deps, {
      ...(mapped.ok ? {} : { code: mapped.error.code }),
      ...(status === undefined ? {} : { status }),
      latencyMs: Math.max(0, (deps.now ?? Date.now)() - startedAt),
      inputChars,
      answerChars: request.answer?.length ?? 0,
    });
    return mapped;
  }
}
