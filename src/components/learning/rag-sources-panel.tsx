import { Link } from "@tanstack/react-router";
import { Check, Database, Plus, Sparkles } from "lucide-react";

import { SourceUploader } from "@/components/source-uploader";
import { EmptyState, LoadingState } from "@/components/workspace/state-panel";
import { formatNumber } from "@/lib/format";
import type { RagCorpus } from "@/lib/rag-store";

type Props = {
  corpus: RagCorpus;
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  title?: string;
  description?: string;
};

export function RagSourcesPanel({
  corpus,
  enabled,
  onEnabledChange,
  title = "Fuentes de la mayéutica",
  description = "Cada pregunta recupera pasajes de las fuentes activas y los cita en la respuesta.",
}: Props) {
  const hasDocuments = corpus.documents.length > 0;
  const activeDocuments = corpus.stats.activeDocuments;
  const chunks = corpus.stats.chunks;

  return (
    <section
      className="rounded-2xl border border-line bg-surface p-4 sm:p-5"
      aria-labelledby="rag-sources-title"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            id="rag-sources-title"
            className="flex items-center gap-2 font-serif text-xl text-foreground"
          >
            <Database className="h-4 w-4 text-gold" aria-hidden="true" />
            {title}
          </h2>
          <p className="mt-1 max-w-2xl font-sans text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
        {hasDocuments ? (
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => onEnabledChange(!enabled)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-background px-3 py-2 font-sans text-xs font-bold text-foreground transition-colors hover:bg-accent"
          >
            <span
              className={`relative inline-block h-5 w-9 shrink-0 rounded-full transition-colors ${
                enabled ? "bg-gold/40" : "bg-accent"
              }`}
              aria-hidden="true"
            >
              <span
                className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full transition-transform ${
                  enabled ? "translate-x-4 bg-gold" : "translate-x-0 bg-muted-foreground"
                }`}
              />
            </span>
            {enabled ? (activeDocuments > 0 ? "RAG activo" : "RAG sin fuentes") : "Modo general"}
          </button>
        ) : null}
      </div>

      {corpus.loading ? (
        <LoadingState label="Cargando tus fuentes…" rows={1} variant="inline" className="mt-4" />
      ) : !hasDocuments ? (
        <div className="mt-4">
          <EmptyState compact icon={Database} title="Sin fuentes" />
          <p className="mt-2 font-sans text-xs leading-relaxed text-muted-foreground">
            Sube un PDF, texto, Markdown, CSV, HTML o JSON. La mayéutica preguntará sobre ese
            material y citará el pasaje que use.
          </p>
          <div className="mt-3">
            <SourceUploader corpus={corpus} compact />
          </div>
        </div>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-2 font-sans text-[11px] font-semibold">
            <span className="rounded-full border border-gold/25 bg-gold/5 px-3 py-1 text-gold">
              {formatNumber(activeDocuments)}{" "}
              {activeDocuments === 1 ? "fuente activa" : "fuentes activas"}
            </span>
            <span className="rounded-full border border-line bg-background px-3 py-1 text-muted-foreground">
              {formatNumber(chunks)} pasajes
            </span>
            {activeDocuments === 0 ? (
              <span className="rounded-full border border-destructive/30 bg-destructive/5 px-3 py-1 text-destructive">
                Activa una fuente para usar RAG
              </span>
            ) : null}
          </div>

          <ul className="mt-3 flex flex-wrap gap-2" aria-label="Fuentes disponibles">
            {corpus.documents.map((document) => (
              <li key={document.id}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={document.active}
                  onClick={() => void corpus.toggle(document.id)}
                  className={`inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border px-3 py-2 font-sans text-xs font-semibold transition-colors ${
                    document.active
                      ? "border-gold/40 bg-gold/10 text-gold"
                      : "border-line bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {document.active ? (
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : null}
                  <span className="truncate">{document.name}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <details className="min-w-0 flex-1">
              <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-xl border border-line bg-background px-3 py-2 font-sans text-xs font-bold text-foreground transition-colors hover:border-gold/40 hover:text-gold">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Añadir otra fuente
              </summary>
              <div className="mt-3">
                <SourceUploader corpus={corpus} compact />
              </div>
            </details>
            <Link
              to="/sources"
              className="inline-flex min-h-11 items-center gap-1.5 font-sans text-xs font-bold text-gold hover:underline"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Gestionar biblioteca
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
