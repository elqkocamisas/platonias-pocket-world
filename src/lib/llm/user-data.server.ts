import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

function client(supabase: SupabaseClient<Database>): SupabaseClient {
  return supabase as unknown as SupabaseClient;
}

type Row = { user_id?: unknown };
type Filters = Record<string, string>;

async function deleteRowsOrThrow(
  database: SupabaseClient,
  table: string,
  filters: Filters,
  message: string,
): Promise<void> {
  let deletion = database.from(table).delete();
  for (const [column, value] of Object.entries(filters)) deletion = deletion.eq(column, value);
  const deleted = await deletion.select("user_id");
  if (deleted.error) throw new Error(message);
  if ((deleted.data?.length ?? 0) > 0) return;

  let remaining = database.from(table).select("user_id");
  for (const [column, value] of Object.entries(filters)) remaining = remaining.eq(column, value);
  const check = await remaining.limit(1);
  if (check.error) throw new Error(message);
  if (((check.data ?? []) as Row[]).length > 0) {
    throw new Error(`${message} Permisos insuficientes para confirmar el borrado.`);
  }
}

export async function deleteDocumentConsentRow(
  supabase: SupabaseClient<Database>,
  input: { userId: string; documentId: string },
): Promise<void> {
  await deleteRowsOrThrow(
    client(supabase),
    "llm_document_consent",
    { user_id: input.userId, document_id: input.documentId },
    "No se pudo borrar el consentimiento de IA del documento.",
  );
}

export async function deleteUserLlmData(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<void> {
  const database = client(supabase);
  await deleteRowsOrThrow(
    database,
    "llm_document_consent",
    { user_id: userId },
    "No se pudieron borrar tus consentimientos de IA.",
  );
  await deleteRowsOrThrow(
    database,
    "llm_daily_usage",
    { user_id: userId },
    "No se pudo borrar tu cuota local de IA.",
  );
}
