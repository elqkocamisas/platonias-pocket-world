import type { LlmGatewayRequest, LlmGatewayResponse } from "./types";

export interface LlmProvider {
  complete(request: LlmGatewayRequest): Promise<LlmGatewayResponse>;
}

export type GatewayCaller = (request: LlmGatewayRequest) => Promise<LlmGatewayResponse>;
