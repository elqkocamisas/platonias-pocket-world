import { LlmProviderError, isLlmProviderError } from "./errors";
import type { LlmGatewayRequest, LlmGatewayResponse } from "./types";
import type { LlmProvider } from "./provider";

export type CircuitState = "closed" | "open" | "half-open";

export type CircuitBreakerOptions = {
  failureThreshold?: number;
  cooldownMs?: number;
  now?: () => number;
};

export class CircuitBreaker {
  private failures = 0;
  private stateValue: CircuitState = "closed";
  private openedAt = 0;
  private readonly failureThreshold: number;
  private readonly cooldownMs: number;
  private readonly now: () => number;

  constructor(options: CircuitBreakerOptions = {}) {
    this.failureThreshold = Math.max(1, options.failureThreshold ?? 3);
    this.cooldownMs = Math.max(0, options.cooldownMs ?? 30_000);
    this.now = options.now ?? Date.now;
  }

  get state(): CircuitState {
    if (this.stateValue === "open" && this.now() - this.openedAt >= this.cooldownMs) {
      return "half-open";
    }
    return this.stateValue;
  }

  canRequest(): boolean {
    return this.state !== "open";
  }

  recordSuccess(): void {
    this.failures = 0;
    this.stateValue = "closed";
  }

  recordFailure(): void {
    this.failures += 1;
    if (this.failures >= this.failureThreshold) {
      this.stateValue = "open";
      this.openedAt = this.now();
    }
  }
}

export function isTransientFailure(response: LlmGatewayResponse): boolean {
  return (
    response.ok === false &&
    (response.error.code === "sin-conexion" || response.error.code === "cuota-proveedor")
  );
}

export class CircuitBreakerProvider implements LlmProvider {
  private readonly breaker: CircuitBreaker;
  private readonly inner: LlmProvider;

  constructor(inner: LlmProvider, breaker = new CircuitBreaker()) {
    this.inner = inner;
    this.breaker = breaker;
  }

  async complete(request: LlmGatewayRequest): Promise<LlmGatewayResponse> {
    if (!this.breaker.canRequest()) {
      throw new LlmProviderError("sin-conexion", "Circuito de IA abierto.");
    }
    try {
      const response = await this.inner.complete(request);
      if (isTransientFailure(response)) this.breaker.recordFailure();
      else this.breaker.recordSuccess();
      return response;
    } catch (error) {
      if (isLlmProviderError(error) || error instanceof Error) this.breaker.recordFailure();
      throw error;
    }
  }
}
