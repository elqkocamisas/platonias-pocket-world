import type { LlmErrorCode, LlmGatewayFailure } from "./types";

export const LLM_ERROR_REASONS: Record<LlmErrorCode, string> = {
  "sin-sesion":
    "Inicia sesión para usar la IA con tus fuentes. Mientras tanto, puedes seguir estudiando en tu dispositivo.",
  "sesion-caducada":
    "Tu sesión ha caducado. Vuelve a entrar y reinténtalo; puedes seguir en tu dispositivo.",
  "sin-conexion": "No hay conexión con el servidor. Lagrange sigue funcionando en tu dispositivo.",
  "cuota-proveedor":
    "El servicio de IA ha limitado las consultas. Espera un momento o continúa en tu dispositivo.",
  "cuota-diaria":
    "Has alcanzado el límite diario de IA. Puedes seguir en tu dispositivo hasta mañana.",
  "respuesta-invalida":
    "El servicio de IA devolvió una respuesta que no pudimos comprobar. Usamos tu dispositivo.",
  "proveedor-ausente":
    "La IA no está disponible en este momento. Puedes seguir estudiando en tu dispositivo.",
  "servicio-no-configurado":
    "El límite de IA no está disponible. Puedes seguir en tu dispositivo y reintentar.",
  "sin-consentimiento":
    "No has dado permiso para enviar esta fuente. El estudio sigue en tu dispositivo.",
  "solicitud-invalida": "La solicitud de IA no es válida. El estudio sigue en tu dispositivo.",
};

export function failure(code: LlmErrorCode, retryAfterMs?: number): LlmGatewayFailure {
  return {
    ok: false,
    error: {
      code,
      message: LLM_ERROR_REASONS[code],
      ...(retryAfterMs === undefined ? {} : { retryAfterMs }),
    },
  };
}

export class LlmProviderError extends Error {
  readonly code: LlmErrorCode | "modelo-retirado";
  readonly status?: number;
  readonly retryAfterMs?: number;

  constructor(
    code: LlmErrorCode | "modelo-retirado",
    message: string,
    options: { status?: number; retryAfterMs?: number } = {},
  ) {
    super(message);
    this.name = "LlmProviderError";
    this.code = code;
    if (options.status !== undefined) this.status = options.status;
    if (options.retryAfterMs !== undefined) this.retryAfterMs = options.retryAfterMs;
  }
}

export function isLlmProviderError(error: unknown): error is LlmProviderError {
  return error instanceof LlmProviderError;
}

export function toFailure(error: unknown): LlmGatewayFailure {
  if (isLlmProviderError(error)) {
    if (error.code === "modelo-retirado") return failure("proveedor-ausente");
    return failure(error.code, error.retryAfterMs);
  }
  return failure("sin-conexion");
}
