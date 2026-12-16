import type { LlmGatewayRequest, LlmGatewayResponse } from "./types";
import type { LlmProvider } from "./provider";

export type FakeHandler = (request: LlmGatewayRequest, call: number) => Promise<LlmGatewayResponse>;

export class FakeLlmProvider implements LlmProvider {
  readonly requests: LlmGatewayRequest[] = [];
  private readonly handler: FakeHandler;

  constructor(handler: FakeHandler) {
    this.handler = handler;
  }

  static fromResponses(responses: readonly LlmGatewayResponse[]): FakeLlmProvider {
    return new FakeLlmProvider(async (_request, call) => {
      const response = responses[Math.min(call, responses.length - 1)];
      if (!response) throw new Error("El proveedor falso no tiene respuestas configuradas.");
      return response;
    });
  }

  async complete(request: LlmGatewayRequest): Promise<LlmGatewayResponse> {
    this.requests.push(request);
    return this.handler(request, this.requests.length - 1);
  }
}
