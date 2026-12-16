import type { LlmErrorCode, LlmGatewayFailure } from "./types";

export const LLM_ERROR_REASONS: Record<LlmErrorCode, string> = {
  "sin-sesion":
    "Inicia sesión para usar la IA semántica. Mientras tanto, el estudio sigue en modo local.",
  "sesion-caducada":
    "Tu sesión ha caducado. Vuelve a entrar y reintenta; el modo local sigue disponible.",
  "sin-conexion": "No hay conexión con el servidor. Lagrange sigue funcionando en modo local.",
  "cuota-proveedor":
    "El proveedor ha limitado las peticiones. Espera un momento o continúa en modo local.",
  "cuota-diaria":
    "Has alcanzado el límite diario de IA. El modo local seguirá disponible hasta mañana.",
  "respuesta-invalida":
    "El proveedor devolvió una respuesta que no se pudo validar. Se usa el motor local.",
  "proveedor-ausente":
    "La IA semántica no está configurada en el servidor. El modo local sigue activo.",
  "servicio-no-configurado":
    "El servicio de cuota de IA no está configurado. El modo local sigue activo y puedes reintentar.",
  "sin-consentimiento":
    "No has autorizado el envío de este documento. El estudio sigue en modo local.",
  "solicitud-invalida": "La solicitud de IA no es válida. El estudio sigue en modo local.",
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
