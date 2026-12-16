import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

export type LlmSchemaStatus = {
  ready: boolean;
  missing: string[];
};

type SchemaRow = {
  consent_table?: unknown;
  usage_table?: unknown;
  quota_function?: unknown;
  select_policies?: unknown;
  delete_policies?: unknown;
};

export async function readLlmSchemaStatus(
  supabase: SupabaseClient<Database>,
): Promise<LlmSchemaStatus> {
  const client = supabase as unknown as SupabaseClient;
  const { data, error } = await client.rpc("llm_schema_status");
  if (error) {
    return { ready: false, missing: ["función llm_schema_status"] };
  }

  const row = (Array.isArray(data) ? data[0] : data) as SchemaRow | null;
  if (!row) return { ready: false, missing: ["estado del esquema"] };

  const missing: string[] = [];
  if (row.consent_table !== true) missing.push("tabla llm_document_consent");
  if (row.usage_table !== true) missing.push("tabla llm_daily_usage");
  if (row.quota_function !== true) missing.push("función consume_llm_quota");
  if (row.select_policies !== true) missing.push("políticas de lectura propias");
  if (row.delete_policies !== true) missing.push("políticas de borrado propias");

  return { ready: missing.length === 0, missing };
}
