export const LLM_TASKS = [
  "concept-extraction",
  "question-generation",
  "answer-evaluation",
  "explanation",
  "dialogue-summary",
] as const;

export type LlmTask = (typeof LLM_TASKS)[number];

export const CONSENT_VERSION = "2026-12-16-v1";
export const PROMPT_VERSION = "llm-prompts-v1";
export const LLM_GATEWAY_VERSION = "llm-gateway-v1";

export type LlmErrorCode =
  | "sin-sesion"
  | "sesion-caducada"
  | "sin-conexion"
  | "cuota-proveedor"
  | "cuota-diaria"
  | "respuesta-invalida"
  | "proveedor-ausente"
  | "servicio-no-configurado"
  | "sin-consentimiento"
  | "solicitud-invalida";

export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export type LlmGatewayRequest = {
  task: LlmTask;
  documentId: string;
  consentVersion: string;
  source: string;
  focus?: string;
  answer?: string;
};

export type LlmGatewayError = {
  code: LlmErrorCode;
  message: string;
  retryAfterMs?: number;
};

export type LlmGatewaySuccess = {
  ok: true;
  data: JsonValue;
  model: string;
  latencyMs: number;
  promptVersion: string;
};

export type LlmGatewayFailure = {
  ok: false;
  error: LlmGatewayError;
};

export type LlmGatewayResponse = LlmGatewaySuccess | LlmGatewayFailure;

export type LlmQuotaResult =
  | { allowed: true; requests: number; inputChars: number; resetAt: string }
  | { allowed: false; resetAt: string };

export type LlmHealth = {
  serverVersion: string;
  providerConfigured: boolean;
  modelCount: number;
  dailyRequestLimit: number;
  dailyCharLimit: number;
  consentVersion: string;
  schemaReady: boolean;
  schemaMissing: string[];
};

export type LlmLogEvent = {
  code?: LlmErrorCode;
  status?: number;
  model?: string;
  latencyMs?: number;
  inputChars: number;
  answerChars: number;
  attempt?: number;
};
