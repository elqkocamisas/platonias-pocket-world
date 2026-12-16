import { CONSENT_VERSION, LLM_TASKS, type LlmGatewayRequest } from "./types";

export const MAX_SOURCE_CHARS = 12_000;
export const MAX_ANSWER_CHARS = 6_000;
export const MAX_FOCUS_CHARS = 300;
export const MAX_DOCUMENT_ID_CHARS = 128;
export const MAX_CONSENT_VERSION_CHARS = 64;
export const DEFAULT_DAILY_REQUESTS = 30;
export const DEFAULT_DAILY_CHARS = 120_000;
export const DEFAULT_TIMEOUT_MS = 45_000;
export const DEFAULT_MAX_MODELS = 3;

type ValidationResult = { ok: true; request: LlmGatewayRequest } | { ok: false; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTask(value: unknown): value is LlmGatewayRequest["task"] {
  return typeof value === "string" && (LLM_TASKS as readonly string[]).includes(value);
}

export function validateGatewayRequest(input: unknown): ValidationResult {
  if (!isRecord(input)) return { ok: false, message: "La solicitud no es un objeto válido." };
  if (!isTask(input["task"])) return { ok: false, message: "Tarea de IA no admitida." };

  const documentId = input["documentId"];
  if (typeof documentId !== "string" || documentId.length === 0) {
    return { ok: false, message: "Falta el identificador del documento." };
  }
  if (documentId.length > MAX_DOCUMENT_ID_CHARS) {
    return { ok: false, message: "El identificador del documento es demasiado largo." };
  }

  const consentVersion = input["consentVersion"];
  if (typeof consentVersion !== "string" || consentVersion !== CONSENT_VERSION) {
    return { ok: false, message: "La versión de consentimiento no es válida." };
  }

  const source = input["source"];
  if (typeof source !== "string" || source.trim().length === 0) {
    return { ok: false, message: "La fuente está vacía." };
  }
  if (source.length > MAX_SOURCE_CHARS) {
    return {
      ok: false,
      message: `La fuente supera ${MAX_SOURCE_CHARS.toLocaleString("es")} caracteres.`,
    };
  }

  const focus = input["focus"];
  if (focus !== undefined && typeof focus !== "string") {
    return { ok: false, message: "El foco no es texto." };
  }
  if (typeof focus === "string" && focus.length > MAX_FOCUS_CHARS) {
    return { ok: false, message: `El foco supera ${MAX_FOCUS_CHARS} caracteres.` };
  }

  const answer = input["answer"];
  if (answer !== undefined && typeof answer !== "string") {
    return { ok: false, message: "La respuesta no es texto." };
  }
  if (typeof answer === "string" && answer.length > MAX_ANSWER_CHARS) {
    return {
      ok: false,
      message: `La respuesta supera ${MAX_ANSWER_CHARS.toLocaleString("es")} caracteres.`,
    };
  }

  return {
    ok: true,
    request: {
      task: input["task"],
      documentId,
      consentVersion,
      source,
      ...(focus === undefined ? {} : { focus }),
      ...(answer === undefined ? {} : { answer }),
    },
  };
}

export function clampPositiveInt(value: string | undefined, fallback: number, max: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.min(parsed, max);
}
