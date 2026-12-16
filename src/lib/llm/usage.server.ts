import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import { DEFAULT_DAILY_CHARS, DEFAULT_DAILY_REQUESTS, clampPositiveInt } from "./limits";
import type { LlmQuotaResult } from "./types";

export type DailyLimits = {
  requests: number;
  chars: number;
};

export function dailyLimits(): DailyLimits {
  return {
    requests: clampPositiveInt(process.env["LLM_DAILY_REQUESTS"], DEFAULT_DAILY_REQUESTS, 500),
    chars: clampPositiveInt(process.env["LLM_DAILY_CHARS"], DEFAULT_DAILY_CHARS, 2_000_000),
  };
}

type QuotaRow = {
  allowed?: unknown;
  requests?: unknown;
  input_chars?: unknown;
  reset_at?: unknown;
};

export class LlmServiceNotConfiguredError extends Error {
  constructor(message = "El servicio de cuota de IA no está configurado.") {
    super(message);
    this.name = "LlmServiceNotConfiguredError";
  }
}

export async function consumeDailyQuota(
  supabase: SupabaseClient<Database>,
  input: { requests: number; inputChars: number },
): Promise<LlmQuotaResult> {
  const limits = dailyLimits();
  const client = supabase as unknown as SupabaseClient;
  const { data, error } = await client.rpc("consume_llm_quota", {
    p_requests: input.requests,
    p_chars: input.inputChars,
    p_max_requests: limits.requests,
    p_max_chars: limits.chars,
  });

  if (error) throw new LlmServiceNotConfiguredError("No se pudo verificar la cuota diaria de IA.");

  const row = (Array.isArray(data) ? data[0] : data) as QuotaRow | null;
  if (!row || typeof row.allowed !== "boolean") {
    throw new LlmServiceNotConfiguredError("La cuota diaria de IA no está configurada.");
  }

  const resetAt = typeof row.reset_at === "string" ? row.reset_at : new Date().toISOString();
  if (!row.allowed) return { allowed: false, resetAt };

  return {
    allowed: true,
    requests: typeof row.requests === "number" ? row.requests : input.requests,
    inputChars: typeof row.input_chars === "number" ? row.input_chars : input.inputChars,
    resetAt,
  };
}
