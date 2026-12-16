import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { runLlmGateway } from "./llm/gateway-core";
import {
  CONSENT_VERSION,
  LLM_GATEWAY_VERSION,
  type LlmGatewayRequest,
  type LlmHealth,
} from "./llm/types";

export const llmGateway = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => data as LlmGatewayRequest)
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const [
      { callProvider, providerStatus },
      { consumeDailyQuota: consume },
      { hasDocumentConsent: hasConsent },
    ] = await Promise.all([
      import("./llm/provider.server"),
      import("./llm/usage.server"),
      import("./llm/consent.server"),
    ]);

    const status = providerStatus();
    const provider = status.configured ? { complete: callProvider } : null;

    return runLlmGateway(data, {
      session: { userId: context.userId },
      provider,
      hasConsent: (input) => hasConsent(context.supabase, input),
      consumeQuota: (input) => consume(context.supabase, input),
      logger: (event) => {
        console.info("[llm-gateway]", event);
      },
    });
  });

export const llmHealth = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<LlmHealth> => {
    setResponseHeader("Cache-Control", "no-store");
    const [{ providerStatus }, { dailyLimits }, { readLlmSchemaStatus }] = await Promise.all([
      import("./llm/provider.server"),
      import("./llm/usage.server"),
      import("./llm/schema.server"),
    ]);
    const limits = dailyLimits();
    const status = providerStatus();
    const schema = await readLlmSchemaStatus(context.supabase);
    return {
      serverVersion: LLM_GATEWAY_VERSION,
      providerConfigured: status.configured,
      modelCount: status.modelCount,
      dailyRequestLimit: limits.requests,
      dailyCharLimit: limits.chars,
      consentVersion: CONSENT_VERSION,
      schemaReady: schema.ready,
      schemaMissing: schema.missing,
    };
  });

function parseDocumentId(input: unknown): string {
  if (!input || typeof input !== "object" || !("documentId" in input)) {
    throw new Error("Falta el documento.");
  }
  const documentId = input.documentId;
  if (typeof documentId !== "string" || documentId.length === 0 || documentId.length > 128) {
    throw new Error("Documento inválido.");
  }
  return documentId;
}

function parseConsentGrant(input: unknown): { documentId: string; consentVersion: string } {
  const documentId = parseDocumentId(input);
  if (!input || typeof input !== "object" || !("consentVersion" in input)) {
    throw new Error("Falta la versión de consentimiento.");
  }
  const consentVersion = input.consentVersion;
  if (typeof consentVersion !== "string" || consentVersion !== CONSENT_VERSION) {
    throw new Error("La versión de consentimiento no es válida.");
  }
  return { documentId, consentVersion };
}

function parseDocumentIds(input: unknown): string[] {
  if (!input || typeof input !== "object" || !("documentIds" in input)) {
    throw new Error("Faltan los documentos.");
  }
  const documentIds = input.documentIds;
  if (!Array.isArray(documentIds) || documentIds.length > 100) {
    throw new Error("Lista de documentos inválida.");
  }
  return documentIds.filter(
    (id): id is string => typeof id === "string" && id.length > 0 && id.length <= 128,
  );
}

export const llmConsentStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => parseDocumentIds(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { listDocumentConsent } = await import("./llm/consent.server");
    return listDocumentConsent(context.supabase, context.userId, data);
  });

export const grantLlmConsent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => parseConsentGrant(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { grantDocumentConsent } = await import("./llm/consent.server");
    await grantDocumentConsent(context.supabase, { userId: context.userId, ...data });
    return { ok: true };
  });

export const revokeLlmConsent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => parseDocumentId(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { revokeDocumentConsent } = await import("./llm/consent.server");
    await revokeDocumentConsent(context.supabase, { userId: context.userId, documentId: data });
    return { ok: true };
  });

export const deleteLlmConsent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => parseDocumentId(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { deleteDocumentConsentRow } = await import("./llm/user-data.server");
    await deleteDocumentConsentRow(context.supabase, {
      userId: context.userId,
      documentId: data,
    });
    return { ok: true };
  });

export const deleteMyLlmData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { deleteUserLlmData } = await import("./llm/user-data.server");
    await deleteUserLlmData(context.supabase, context.userId);
    return { ok: true };
  });
