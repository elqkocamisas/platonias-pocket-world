import { isLlmProviderError } from "./errors";
import type { LlmGatewayResponse } from "./types";

export type RetryOptions = {
  attempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
};

const RETRYABLE_CODES = new Set(["sin-conexion", "cuota-proveedor"]);

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isRetryableFailure(response: LlmGatewayResponse): boolean {
  return response.ok === false && RETRYABLE_CODES.has(response.error.code);
}

function retryAfterOf(error: unknown): number | undefined {
  if (!isLlmProviderError(error)) return undefined;
  return error.retryAfterMs;
}

function isRetryableError(error: unknown): boolean {
  if (!isLlmProviderError(error)) return true;
  return error.code === "sin-conexion" || error.code === "cuota-proveedor";
}

export async function withRetry<T extends LlmGatewayResponse>(
  operation: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const attempts = Math.max(1, options.attempts ?? 2);
  const baseDelayMs = options.baseDelayMs ?? 350;
  const maxDelayMs = options.maxDelayMs ?? 4_000;
  const sleep = options.sleep ?? defaultSleep;

  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const result = await operation();
      if (attempt < attempts - 1 && isRetryableFailure(result)) {
        const delay =
          result.ok === false && result.error.retryAfterMs !== undefined
            ? Math.min(result.error.retryAfterMs, maxDelayMs)
            : Math.min(baseDelayMs * 2 ** attempt, maxDelayMs);
        await sleep(delay);
        continue;
      }
      return result;
    } catch (error) {
      lastError = error;
      if (!isRetryableError(error) || attempt >= attempts - 1) break;
      const delay = Math.min(retryAfterOf(error) ?? baseDelayMs * 2 ** attempt, maxDelayMs);
      await sleep(delay);
    }
  }

  if (lastError instanceof Error) throw lastError;
  throw new Error("La operación de IA falló después de los reintentos.");
}
