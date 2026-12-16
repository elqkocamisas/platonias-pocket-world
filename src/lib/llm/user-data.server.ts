import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

function client(supabase: SupabaseClient<Database>): SupabaseClient {
  return supabase as unknown as SupabaseClient;
}

export async function deleteDocumentConsentRow(
  supabase: SupabaseClient<Database>,
  input: { userId: string; documentId: string },
): Promise<void> {
  const { error } = await client(supabase)
    .from("llm_document_consent")
    .delete()
    .eq("user_id", input.userId)
    .eq("document_id", input.documentId);
  if (error) throw new Error("No se pudo borrar el consentimiento de IA del documento.");
}

export async function deleteUserLlmData(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<void> {
  const database = client(supabase);
  const consent = await database.from("llm_document_consent").delete().eq("user_id", userId);
  if (consent.error) throw new Error("No se pudieron borrar tus consentimientos de IA.");
  const usage = await database.from("llm_daily_usage").delete().eq("user_id", userId);
  if (usage.error) throw new Error("No se pudo borrar tu cuota local de IA.");
}
