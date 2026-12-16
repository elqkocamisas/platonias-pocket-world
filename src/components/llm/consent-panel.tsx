import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useLlmConsentMap, useLlmConsentMutations, useLlmSession } from "@/lib/llm/hooks";
import { CONSENT_COPY } from "@/lib/llm/consent";
import type { RagDocument } from "@/lib/rag";

type ConsentPanelProps = {
  documents: readonly RagDocument[];
};

export function ConsentPanel({ documents }: ConsentPanelProps) {
  const { session } = useLlmSession();
  const queryClient = useQueryClient();
  const ids = documents.map((document) => document.id);
  const consent = useLlmConsentMap(ids);
  const { grant, revoke } = useLlmConsentMutations();
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["llm-consent"] });

  const grantMutation = useMutation({
    mutationFn: (documentId: string) =>
      grant({ data: { documentId, consentVersion: CONSENT_COPY.version } }),
    onMutate: (documentId) => setPendingId(documentId),
    onSuccess: async () => {
      setError(null);
      await invalidate();
    },
    onError: (cause) =>
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el consentimiento."),
    onSettled: () => setPendingId(null),
  });

  const revokeMutation = useMutation({
    mutationFn: (documentId: string) => revoke({ data: { documentId } }),
    onMutate: (documentId) => setPendingId(documentId),
    onSuccess: async () => {
      setError(null);
      await invalidate();
    },
    onError: (cause) =>
      setError(cause instanceof Error ? cause.message : "No se pudo revocar el consentimiento."),
    onSettled: () => setPendingId(null),
  });

  if (!session) {
    return (
      <p className="font-serif text-muted-foreground">
        Inicia sesión para gestionar el consentimiento de IA.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-serif text-xl text-foreground">{CONSENT_COPY.title}</h3>
        <p className="mt-2 font-serif text-sm leading-relaxed text-muted-foreground">
          {CONSENT_COPY.summary}
        </p>
        <p className="mt-2 rounded-lg border border-gold/30 bg-gold/5 p-3 font-serif text-sm leading-relaxed text-foreground">
          {CONSENT_COPY.warning}
        </p>
        {CONSENT_COPY.providerPolicyUrl ? (
          <p className="mt-2 font-serif text-sm text-muted-foreground">
            Política de privacidad de {CONSENT_COPY.providerName}:{" "}
            <a
              href={CONSENT_COPY.providerPolicyUrl}
              target="_blank"
              rel="noreferrer"
              className="text-gold underline underline-offset-2"
            >
              consultar
            </a>
            .
          </p>
        ) : null}
        <p className="mt-2 font-mono text-[11px] text-muted-foreground">{CONSENT_COPY.revoke}</p>
      </div>

      {documents.length === 0 ? (
        <p className="rounded-lg border border-line bg-background p-4 font-serif text-sm text-muted-foreground">
          No hay documentos importados. La IA semántica solo puede autorizarse por documento.
        </p>
      ) : (
        <ul className="space-y-2">
          {documents.map((document) => {
            const granted = consent.data?.[document.id] ?? false;
            const busy = pendingId === document.id;
            return (
              <li
                key={document.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-background p-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-serif text-sm text-foreground">{document.name}</p>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    {granted ? "Autorizado para IA semántica" : "Solo motor local"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy || consent.isLoading}
                  onClick={() =>
                    granted ? revokeMutation.mutate(document.id) : grantMutation.mutate(document.id)
                  }
                  className={`shrink-0 rounded-md border px-3 py-1.5 font-mono text-[11px] disabled:opacity-50 ${
                    granted
                      ? "border-line text-muted-foreground hover:text-foreground"
                      : "border-gold/40 bg-gold/10 text-gold"
                  }`}
                >
                  {busy ? "Guardando…" : granted ? "Revocar" : "Autorizar"}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {consent.isError ? (
        <p className="font-mono text-[11px] text-destructive" role="alert">
          No se pudo verificar el consentimiento en el servidor. La app sigue en modo local.
        </p>
      ) : null}
      {error ? (
        <p className="font-mono text-[11px] text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
