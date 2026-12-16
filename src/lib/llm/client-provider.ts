import { failure } from "./errors";
import type { LlmGatewayRequest, LlmGatewayResponse } from "./types";
import type { GatewayCaller, LlmProvider } from "./provider";

function callerError(error: unknown): LlmGatewayResponse {
  const message = error instanceof Error ? error.message : "";
  if (/401|unauthorized|invalid token/i.test(message)) return failure("sesion-caducada");
  return failure("sin-conexion");
}

export class HttpLlmProvider implements LlmProvider {
  private readonly call: GatewayCaller;

  constructor(call: GatewayCaller) {
    this.call = call;
  }

  async complete(request: LlmGatewayRequest): Promise<LlmGatewayResponse> {
    try {
      return await this.call(request);
    } catch (error) {
      return callerError(error);
    }
  }
}
