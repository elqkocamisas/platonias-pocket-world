import type { LlmGatewayFailure } from "./types";

export type FallbackResult<T> = {
  value: T;
  source: "remote" | "local";
  error?: LlmGatewayFailure;
};

export async function withLocalFallback<T>(input: {
  remote: () => Promise<T>;
  local: () => Promise<T>;
  isFailure?: (value: T) => boolean;
  onFallback?: (error: unknown) => void;
}): Promise<FallbackResult<T>> {
  try {
    const value = await input.remote();
    if (input.isFailure?.(value)) {
      input.onFallback?.(value);
      return {
        value: await input.local(),
        source: "local",
        ...(typeof value === "object" && value !== null && "ok" in value && value.ok === false
          ? { error: value as unknown as LlmGatewayFailure }
          : {}),
      };
    }
    return { value, source: "remote" };
  } catch (error) {
    input.onFallback?.(error);
    const failure =
      error && typeof error === "object" && "ok" in error && error.ok === false
        ? (error as LlmGatewayFailure)
        : undefined;
    return {
      value: await input.local(),
      source: "local",
      ...(failure ? { error: failure } : {}),
    };
  }
}
