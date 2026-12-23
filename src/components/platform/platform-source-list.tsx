import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FileSearch, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useAuth } from "@/lib/auth-context";
import { formatBytes, formatDate, formatNumber } from "@/lib/format";
import { getSourceExpediente, listPlatformSources } from "@/lib/platform.functions";
import { SOURCE_STATUS_META, STATUS_TONE_CLASS, canRetryAnalysis } from "@/lib/platform/status";
import type { PlatformSource } from "@/lib/platform/types";
import { usePlatform } from "@/lib/platform/use-platform";
import { usePlatformUploader } from "@/lib/platform/upload";

function StatusChip({ source }: { source: PlatformSource }) {
  const meta = SOURCE_STATUS_META[source.status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest ${STATUS_TONE_CLASS[meta.tone]}`}
      title={meta.description}
    >
      {meta.label}
    </span>
  );
}

export function PlatformSourceList({ compact = false }: { compact?: boolean }) {
  const platform = usePlatform();
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const fetchSources = useServerFn(listPlatformSources);
  const { retryDocument, resumeDocument } = usePlatformUploader();
  const [selected, setSelected] = useState<string | null>(null);
  const [retrying, setRetrying] = useState<string | null>(null);
  const resuming = useRef(new Set<string>());

  const sources = useQuery({
    queryKey: ["platform-sources", platform.tenant?.id ?? "none"],
    queryFn: () =>
      fetchSources({
        data: platform.tenant ? { tenantId: platform.tenant.id } : {},
      }),
    enabled: platform.ready && Boolean(platform.tenant),
    retry: false,
  });

  useEffect(() => {
    if (!sources.data || !platform.tenant) return;
    for (const source of sources.data) {
      if (source.status !== "queued" && source.status !== "analyzing") {
        resuming.current.delete(source.id);
        continue;
      }
      if (resuming.current.has(source.id)) continue;
      resuming.current.add(source.id);
      void resumeDocument(source.id)
        .then(async () => {
          await queryClient.invalidateQueries({
            queryKey: ["platform-sources", platform.tenant?.id ?? "none"],
          });
        })
        .catch(() => undefined);
    }
  }, [platform.tenant, queryClient, resumeDocument, sources.data]);

  if (!session) {
    return (
      <p className="rounded-lg border border-line bg-background p-4 font-serif text-sm leading-relaxed text-muted-foreground">
        Entra en tu cuenta para ver los expedientes guardados en tu centro.
      </p>
    );
  }

  if (!platform.ready) {
    return (
      <p className="rounded-lg border border-line bg-background p-4 font-serif text-sm leading-relaxed text-muted-foreground">
        La capa PaaS todavía no está aprovisionada. La biblioteca sigue funcionando en modo local.
        {platform.missing.length > 0 ? (
          <span className="mt-2 block font-mono text-[10px] text-gold">
            Falta: {platform.missing.join(", ")}.
          </span>
        ) : null}
      </p>
    );
  }

  if (!platform.tenant) {
    return (
      <p className="rounded-lg border border-gold/30 bg-gold/5 p-4 font-serif text-sm leading-relaxed text-gold">
        Tu cuenta aún no está asignada a un centro. El administrador global debe asignarte desde
        Administración · Centros.
      </p>
    );
  }

  if (sources.isLoading) {
    return (
      <p className="inline-flex items-center gap-2 font-serif text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Cargando expedientes del centro…
      </p>
    );
  }

  if (sources.error) {
    return <p className="font-serif text-sm text-destructive">{sources.error.message}</p>;
  }

  if (!sources.data || sources.data.length === 0) {
    return (
      <p className="rounded-lg border border-line bg-background p-4 font-serif text-sm text-muted-foreground">
        Todavía no hay fuentes guardadas en este centro.
      </p>
    );
  }

  return (
    <>
      <ul className={compact ? "space-y-2" : "space-y-3"}>
        {sources.data.map((source) => {
          const meta = SOURCE_STATUS_META[source.status];
          return (
            <li key={source.id} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <FileSearch className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                    <h3 className="truncate font-serif text-lg text-foreground">{source.name}</h3>
                  </div>
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-muted-foreground">
                    <span>{formatBytes(source.sizeBytes)}</span>
                    <span>{formatNumber(source.charCount)} caracteres</span>
                    <span>{formatDate(source.createdAt)}</span>
                    <span>{source.sha256.slice(0, 12)}…</span>
                  </p>
                  <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">
                    {meta.description}
                  </p>
                  {source.errorMessage ? (
                    <p className="mt-1 font-mono text-[11px] text-destructive">
                      {source.errorMessage}
                    </p>
                  ) : null}
                </div>
                <StatusChip source={source} />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelected(source.id)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 font-mono text-[11px] text-foreground transition-colors hover:border-gold/40 hover:text-gold"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Ver expediente
                </button>
                {canRetryAnalysis(source.status) ? (
                  <button
                    type="button"
                    disabled={retrying === source.id}
                    onClick={async () => {
                      setRetrying(source.id);
                      try {
                        const result = await retryDocument(source.id);
                        await queryClient.invalidateQueries({
                          queryKey: ["platform-sources", platform.tenant?.id ?? "none"],
                        });
                        if (result.error) toast.warning(result.error);
                        else toast.success("Análisis relanzado.");
                      } catch (error) {
                        toast.error(
                          error instanceof Error ? error.message : "No se pudo reintentar.",
                        );
                      } finally {
                        setRetrying(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-gold/40 hover:text-gold disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${retrying === source.id ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                    {retrying === source.id ? "Reintentando…" : "Reintentar análisis"}
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      <PlatformExpedienteSheet
        documentId={selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </>
  );
}

export function PlatformExpedienteSheet({
  documentId,
  onOpenChange,
}: {
  documentId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const fetchExpediente = useServerFn(getSourceExpediente);
  const expediente = useQuery({
    queryKey: ["platform-expediente", documentId],
    queryFn: () => fetchExpediente({ data: { documentId: documentId! } }),
    enabled: Boolean(documentId),
    retry: false,
  });

  return (
    <Sheet open={Boolean(documentId)} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[min(96vw,42rem)] overflow-y-auto p-0">
        <SheetHeader className="border-b border-line bg-secondary/40 p-5 text-left">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">Expediente</p>
          <SheetTitle className="mt-1 break-words font-serif text-2xl">
            {expediente.data?.source.name ?? "Cargando fuente…"}
          </SheetTitle>
          <SheetDescription className="font-serif text-sm text-muted-foreground">
            {expediente.data
              ? `${expediente.data.tenantName} · ${SOURCE_STATUS_META[expediente.data.source.status].label}`
              : "Trazabilidad completa de la fuente y su análisis."}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 p-5">
          {expediente.isLoading ? (
            <p className="inline-flex items-center gap-2 font-serif text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Cargando expediente…
            </p>
          ) : null}
          {expediente.error ? (
            <p className="font-serif text-sm text-destructive">{expediente.error.message}</p>
          ) : null}
          {expediente.data ? (
            <>
              <section>
                <h3 className="font-mono text-[11px] uppercase tracking-widest text-gold">
                  Huella y estado
                </h3>
                <dl className="mt-2 grid grid-cols-2 gap-2 font-mono text-[11px] text-muted-foreground">
                  <div>
                    <dt className="uppercase tracking-widest">SHA-256</dt>
                    <dd className="break-all text-foreground">{expediente.data.source.sha256}</dd>
                  </div>
                  <div>
                    <dt className="uppercase tracking-widest">Caracteres</dt>
                    <dd className="text-foreground">
                      {formatNumber(expediente.data.source.charCount)}
                    </dd>
                  </div>
                </dl>
              </section>

              <section>
                <h3 className="font-mono text-[11px] uppercase tracking-widest text-gold">
                  Tramos ({expediente.data.sections.length})
                </h3>
                <ol className="mt-2 space-y-2">
                  {expediente.data.sections.map((section) => (
                    <li
                      key={section.id}
                      className="rounded-md border border-line bg-background p-3 font-serif text-sm leading-snug text-muted-foreground"
                    >
                      <span className="mr-2 font-mono text-[10px] uppercase tracking-widest text-gold/80">
                        #{section.sectionIndex + 1}
                      </span>
                      {section.heading ?? "Sin título"} · {formatNumber(section.charCount)}{" "}
                      caracteres
                      <p className="mt-1 line-clamp-3 text-xs">{section.text.slice(0, 280)}…</p>
                    </li>
                  ))}
                </ol>
              </section>

              <section>
                <h3 className="font-mono text-[11px] uppercase tracking-widest text-gold">
                  Conceptos ({expediente.data.concepts.length})
                </h3>
                <ul className="mt-2 space-y-2">
                  {expediente.data.concepts.map((concept) => (
                    <li
                      key={concept.id}
                      className="rounded-md border border-line bg-background p-3"
                    >
                      <p className="font-serif text-base text-foreground">{concept.label}</p>
                      <p className="mt-1 font-serif text-sm text-muted-foreground">
                        {concept.definition}
                      </p>
                      <p className="mt-1 border-l-2 border-gold/40 pl-2 font-serif text-xs italic text-muted-foreground">
                        “{concept.citation}”
                      </p>
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <h3 className="font-mono text-[11px] uppercase tracking-widest text-gold">
                  Preguntas ({expediente.data.questions.length})
                </h3>
                <ul className="mt-2 space-y-2">
                  {expediente.data.questions.map((question) => (
                    <li
                      key={question.id}
                      className="rounded-md border border-line bg-background p-3"
                    >
                      <p className="font-serif text-sm text-foreground">{question.prompt}</p>
                      <p className="mt-1 font-serif text-xs text-muted-foreground">
                        {question.answer}
                      </p>
                      <p className="mt-1 border-l-2 border-gold/40 pl-2 font-serif text-xs italic text-muted-foreground">
                        “{question.citation}”
                      </p>
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <h3 className="font-mono text-[11px] uppercase tracking-widest text-gold">
                  Auditoría
                </h3>
                {expediente.data.reviews.length === 0 ? (
                  <p className="mt-2 font-serif text-sm text-muted-foreground">
                    Sin decisiones de auditoría todavía.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {expediente.data.reviews.map((review) => (
                      <li
                        key={review.id}
                        className="rounded-md border border-line bg-background p-3 font-mono text-[11px] text-muted-foreground"
                      >
                        {review.decision} · {formatDate(review.createdAt)}
                        {review.notes ? (
                          <p className="mt-1 font-serif text-sm text-foreground">{review.notes}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
                <ol className="mt-3 space-y-1 font-mono text-[10px] text-muted-foreground">
                  {expediente.data.events.map((event) => (
                    <li key={event.id}>
                      {event.action} · {formatDate(event.createdAt)}
                    </li>
                  ))}
                </ol>
              </section>
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
