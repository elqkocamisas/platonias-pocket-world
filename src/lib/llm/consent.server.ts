import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

function client(supabase: SupabaseClient<Database>): SupabaseClient {
  return supabase as unknown as SupabaseClient;
}

export async function hasDocumentConsent(
  supabase: SupabaseClient<Database>,
  input: { userId: string; documentId: string; consentVersion: string },
): Promise<boolean> {
  const { data, error } = await client(supabase)
    .from("llm_document_consent")
    .select("document_id")
    .eq("user_id", input.userId)
    .eq("document_id", input.documentId)
    .eq("consent_version", input.consentVersion)
    .is("revoked_at", null)
    .maybeSingle();

  if (error) throw new Error("No se pudo comprobar el consentimiento de IA.");
  return Boolean(data);
}

export async function listDocumentConsent(
  supabase: SupabaseClient<Database>,
  userId: string,
  documentIds: readonly string[],
): Promise<Record<string, boolean>> {
  if (documentIds.length === 0) return {};
  const { data, error } = await client(supabase)
    .from("llm_document_consent")
    .select("document_id")
    .eq("user_id", userId)
    .in("document_id", [...documentIds])
    .is("revoked_at", null);

  if (error) throw new Error("No se pudo cargar el consentimiento de IA.");
  const granted = new Set((data ?? []).map((row: { document_id: string }) => row.document_id));
  return Object.fromEntries(documentIds.map((id) => [id, granted.has(id)]));
}

export async function grantDocumentConsent(
  supabase: SupabaseClient<Database>,
  input: { userId: string; documentId: string; consentVersion: string },
): Promise<void> {
  const { error } = await client(supabase).from("llm_document_consent").upsert(
    {
      user_id: input.userId,
      document_id: input.documentId,
      consent_version: input.consentVersion,
      granted_at: new Date().toISOString(),
      revoked_at: null,
    },
    { onConflict: "user_id,document_id" },
  );
  if (error) throw new Error("No se pudo guardar el consentimiento de IA.");
}

export async function revokeDocumentConsent(
  supabase: SupabaseClient<Database>,
  input: { userId: string; documentId: string },
): Promise<void> {
  const { error } = await client(supabase)
    .from("llm_document_consent")
    .update({ revoked_at: new Date().toISOString() })
    .eq("user_id", input.userId)
    .eq("document_id", input.documentId);
  if (error) throw new Error("No se pudo revocar el consentimiento de IA.");
}
