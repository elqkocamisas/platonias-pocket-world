import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Building2, FileSearch, LibraryBig, LogIn, RefreshCw, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { EmptyState, ErrorState, LoadingState } from "@/components/workspace/state-panel";
import { useAuth } from "@/lib/auth-context";
import { formatBytes, formatDate, formatNumber } from "@/lib/format";
import { getSourceExpediente, listPlatformSources } from "@/lib/platform.functions";
import { SOURCE_STATUS_META, STATUS_TONE_CLASS, canRetryAnalysis } from "@/lib/platform/status";
import type { PlatformSource } from "@/lib/platform/types";
import { usePlatform } from "@/lib/platform/use-platform";
import { usePlatformUploader } from "@/lib/platform/upload";

export type SourceFilter = "all" | "ready" | "review" | "progress" | "error";

export const SOURCE_FILTERS: readonly { id: SourceFilter; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "ready", label: "Publicadas" },
  { id: "review", label: "En revisión" },
  { id: "progress", label: "Preparando" },
  { id: "error", label: "Con problemas" },
];

function matchesFilter(source: PlatformSource, filter: SourceFilter): boolean {
  if (filter === "all") return true;
  if (filter === "ready") return source.status === "approved";
  if (filter === "review") return source.status === "pending_audit";
  if (filter === "progress") {
    return (
      source.status === "uploading" || source.status === "queued" || source.status === "analyzing"
    );
  }
  return source.status === "failed" || source.status === "rejected";
}

function StatusChip({ source }: { source: PlatformSource }) {
  const meta = SOURCE_STATUS_META[source.status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 font-sans text-[11px] font-bold ${STATUS_TONE_CLASS[meta.tone]}`}
      title={meta.description}
    >
      {meta.label}
    </span>
  );
}

const primaryActionClass =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 font-sans text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60";
const secondaryActionClass =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 py-2.5 font-sans text-sm font-semibold text-foreground transition-colors hover:border-gold/40 hover:text-gold disabled:opacity-60";

export function PlatformSourceList({
  compact = false,
  filter = "all",
  onClearFilter,
}: {
  compact?: boolean;
  filter?: SourceFilter;
  onClearFilter?: () => void;
}) {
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
      <EmptyState
        compact
        icon={LogIn}
        title="Entra para ver tus fuentes"
        description="Tus documentos y su revisión se guardan en tu cuenta."
        action={
          <Link to="/account" className={primaryActionClass}>
            Entrar en mi espacio
          </Link>
        }
      />
    );
  }

  if (!platform.ready) {
    return (
      <EmptyState
        compact
        icon={LibraryBig}
        title="La biblioteca del centro aún no está disponible"
        description="Puedes seguir usando tus fuentes en este dispositivo mientras se activa."
      />
    );
  }

  if (!platform.tenant) {
    return (
      <EmptyState
        compact
        icon={Building2}
        title="Tu cuenta aún no tiene centro"
        description="Pide al administrador que te asigne a un centro para guardar y revisar fuentes."
        action={
          <Link to="/account" className={secondaryActionClass}>
            Ver mi cuenta
          </Link>
        }
      />
    );
  }

  if (sources.isLoading) {
    return <LoadingState label="Cargando fuentes del centro…" rows={compact ? 2 : 3} />;
  }

  if (sources.error) {
    return (
      <ErrorState
        compact
        title="No se pudieron cargar las fuentes"
        description={sources.error.message}
        onRetry={() => void sources.refetch()}
      />
    );
  }

  if (!sources.data || sources.data.length === 0) {
    return (
      <EmptyState
        compact
        icon={LibraryBig}
        title="Aún no hay fuentes en el centro"
        description="Sube tu primer documento para que el tutor pueda citarlo y preparar preguntas."
        action={
          <a href="#anadir" className={primaryActionClass}>
            Añadir una fuente
          </a>
        }
      />
    );
  }

  const visible = sources.data.filter((source) => matchesFilter(source, filter));

  if (visible.length === 0) {
    return (
      <EmptyState
        compact
        icon={FileSearch}
        title="No hay fuentes con este filtro"
        description="Prueba con otro estado o vuelve a ver todas tus fuentes."
        action={
          onClearFilter ? (
            <button type="button" onClick={onClearFilter} className={secondaryActionClass}>
              Ver todas
            </button>
          ) : null
        }
      />
    );
  }

  return (
    <>
      <ul className={compact ? "space-y-2" : "space-y-3"}>
        {visible.map((source) => {
          const meta = SOURCE_STATUS_META[source.status];
          const approved = source.status === "approved";
          const retryable = canRetryAnalysis(source.status);
          return (
            <li key={source.id} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <FileSearch className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                    <h3 className="truncate font-serif text-lg text-foreground">{source.name}</h3>
                  </div>
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-sans text-[11px] font-semibold text-muted-foreground">
                    <span>{formatDate(source.createdAt)}</span>
                    <span>{formatBytes(source.sizeBytes)}</span>
                    <span>{formatNumber(source.charCount)} caracteres</span>
                  </p>
                  <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">
                    {meta.description}
                  </p>
                  {source.errorMessage ? (
                    <p className="mt-1 font-sans text-[11px] text-destructive">
                      {source.errorMessage}
                    </p>
                  ) : null}
                </div>
                <StatusChip source={source} />
              </div>

              <details className="mt-3 rounded-xl border border-line bg-background p-3">
                <summary className="flex min-h-11 cursor-pointer items-center font-sans text-xs font-bold text-muted-foreground">
                  Detalles del archivo
                </summary>
                <dl className="mt-2 grid grid-cols-2 gap-2 font-sans text-[11px] text-muted-foreground">
                  <div>
                    <dt className="font-bold uppercase tracking-widest">Tamaño</dt>
                    <dd className="text-foreground">{formatBytes(source.sizeBytes)}</dd>
                  </div>
                  <div>
                    <dt className="font-bold uppercase tracking-widest">Caracteres</dt>
                    <dd className="text-foreground">{formatNumber(source.charCount)}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="font-bold uppercase tracking-widest">Identificador</dt>
                    <dd className="break-all text-foreground">{source.sha256}</dd>
                  </div>
                </dl>
              </details>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {approved ? (
                  <Link to="/dialogues" className={primaryActionClass}>
                    Usar en el tutor
                  </Link>
                ) : retryable ? (
                  <button
                    type="button"
                    disabled={retrying === source.id}
                    aria-busy={retrying === source.id}
                    onClick={async () => {
                      setRetrying(source.id);
                      try {
                        const result = await retryDocument(source.id);
                        await queryClient.invalidateQueries({
                          queryKey: ["platform-sources", platform.tenant?.id ?? "none"],
                        });
                        if (result.error) toast.warning(result.error);
                        else toast.success("Preparación reiniciada.");
                      } catch (error) {
                        toast.error(
                          error instanceof Error ? error.message : "No se pudo reintentar.",
                        );
                      } finally {
                        setRetrying(null);
                      }
                    }}
                    className={primaryActionClass}
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${retrying === source.id ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                    {retrying === source.id ? "Reintentando…" : "Reintentar análisis"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelected(source.id)}
                    className={primaryActionClass}
                  >
                    Ver estado
                  </button>
                )}
                {approved || retryable ? (
                  <button
                    type="button"
                    onClick={() => setSelected(source.id)}
                    className={secondaryActionClass}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Ver expediente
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

const DECISION_LABEL: Record<string, string> = {
  approved: "Aprobada",
  rejected: "Rechazada",
  reanalysis: "Nuevo análisis solicitado",
};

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
              : "Historial de la fuente y su revisión."}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 p-5">
          {expediente.isLoading ? <LoadingState label="Cargando el expediente…" rows={3} /> : null}
          {expediente.error ? (
            <ErrorState
              compact
              title="No se pudo cargar el expediente"
              description={expediente.error.message}
              onRetry={() => void expediente.refetch()}
            />
          ) : null}
          {expediente.data ? (
            <>
              <section>
                <h3 className="font-mono text-[11px] uppercase tracking-widest text-gold">
                  Partes del documento ({expediente.data.sections.length})
                </h3>
                <ol className="mt-2 space-y-2">
                  {expediente.data.sections.map((section) => (
                    <li
                      key={section.id}
                      className="rounded-xl border border-line bg-background p-3 font-serif text-sm leading-snug text-muted-foreground"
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
                      className="rounded-xl border border-line bg-background p-3"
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
                      className="rounded-xl border border-line bg-background p-3"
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
                  Historial de revisión
                </h3>
                {expediente.data.reviews.length === 0 ? (
                  <p className="mt-2 font-serif text-sm text-muted-foreground">
                    Todavía no hay revisiones.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {expediente.data.reviews.map((review) => (
                      <li
                        key={review.id}
                        className="rounded-xl border border-line bg-background p-3 font-sans text-[11px] text-muted-foreground"
                      >
                        <span className="font-bold text-foreground">
                          {DECISION_LABEL[review.decision] ?? review.decision}
                        </span>{" "}
                        · {formatDate(review.createdAt)}
                        {review.notes ? (
                          <p className="mt-1 font-serif text-sm text-foreground">{review.notes}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <details className="rounded-xl border border-line bg-background p-3">
                <summary className="flex min-h-11 cursor-pointer items-center font-sans text-xs font-bold text-muted-foreground">
                  Datos del archivo
                </summary>
                <dl className="mt-2 grid grid-cols-2 gap-2 font-sans text-[11px] text-muted-foreground">
                  <div>
                    <dt className="font-bold uppercase tracking-widest">Tamaño</dt>
                    <dd className="text-foreground">
                      {formatBytes(expediente.data.source.sizeBytes)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold uppercase tracking-widest">Caracteres</dt>
                    <dd className="text-foreground">
                      {formatNumber(expediente.data.source.charCount)}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="font-bold uppercase tracking-widest">Identificador</dt>
                    <dd className="break-all text-foreground">{expediente.data.source.sha256}</dd>
                  </div>
                </dl>
                {expediente.data.events.length > 0 ? (
                  <ol className="mt-3 space-y-1 font-sans text-[10px] text-muted-foreground">
                    {expediente.data.events.map((event) => (
                      <li key={event.id}>
                        {event.action} · {formatDate(event.createdAt)}
                      </li>
                    ))}
                  </ol>
                ) : null}
              </details>
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
