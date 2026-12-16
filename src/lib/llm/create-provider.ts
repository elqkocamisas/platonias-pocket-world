import { CircuitBreakerProvider } from "./circuit-breaker";
import { HttpLlmProvider } from "./client-provider";
import type { GatewayCaller, LlmProvider } from "./provider";
import { withRetry } from "./retry";

export function createLlmProvider(call: GatewayCaller): LlmProvider {
  const inner = new CircuitBreakerProvider(new HttpLlmProvider(call));
  return {
    complete: (request) => withRetry(() => inner.complete(request)),
  };
}
