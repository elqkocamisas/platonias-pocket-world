import { Link } from "@tanstack/react-router";
import { Database, Lock, Search } from "lucide-react";

import { SourceUploader } from "@/components/source-uploader";
import { EvidenceButton } from "@/components/workspace/evidence-sheet";
import type { AcademyLesson } from "@/lib/academia/types";
import { formatNumber } from "@/lib/format";
import type { RagCitation, RagHit } from "@/lib/rag";
import type { RagCorpus } from "@/lib/rag-store";

type Props = {
  corpus: RagCorpus;
  lesson: AcademyLesson;
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  hits: readonly RagHit[];
  citations: readonly RagCitation[];
};

export function RagLessonPanel({
  corpus,
  lesson,
  enabled,
  onEnabledChange,
  hits,
  citations,
}: Props) {
  const hasSources = corpus.stats.activeDocuments > 0;
  const first = citations[0];

  return (
    <section className="mt-5 rounded-xl border border-line bg-surface p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Database className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
          <p className="min-w-0 truncate font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            Búsqueda en tus fuentes ·{" "}
            {hasSources
              ? `${formatNumber(corpus.stats.activeDocuments)} ${
                  corpus.stats.activeDocuments === 1 ? "fuente" : "fuentes"
                } · ${formatNumber(corpus.stats.chunks)} pasajes`
              : "sin fuentes"}
          </p>
        </div>

        {hasSources ? (
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => onEnabledChange(!enabled)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest transition-colors ${
              enabled
                ? "border-gold/40 bg-gold/10 text-gold"
                : "border-line text-muted-foreground hover:text-foreground"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${enabled ? "bg-gold" : "bg-muted-foreground"}`}
              aria-hidden="true"
            />
            {enabled ? "Activo" : "Apagado"}
          </button>
        ) : null}
      </div>

      {!hasSources ? (
        <div className="mt-3">
          <p className="font-serif text-sm leading-relaxed text-muted-foreground">
            Sube un texto para que este módulo encuentre pasajes concretos.
          </p>
          <div className="mt-3">
            <SourceUploader corpus={corpus} compact />
          </div>
        </div>
      ) : enabled ? (
        first ? (
          <div className="mt-3">
            <p className="font-serif text-sm italic leading-snug text-muted-foreground">
              “{first.quote}”
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-mono text-[10px] text-gold">
                  {first.docName} · {hits.length} {hits.length === 1 ? "pasaje" : "pasajes"}
                </p>
                <EvidenceButton citation={first} />
              </div>
              <details className="font-mono text-[10px] text-muted-foreground">
                <summary className="inline-flex cursor-pointer items-center gap-1 hover:text-gold">
                  <Search className="h-3 w-3" aria-hidden="true" />
                  Ver pasajes
                </summary>
                <ul className="mt-2 space-y-2">
                  {citations.map((citation, index) => (
                    <li
                      key={`${citation.docId}-${index}`}
                      className="rounded-md border border-line bg-background p-2"
                    >
                      <p className="text-gold">
                        {citation.docName} · coincidencia {citation.score.toFixed(2)}
                      </p>
                      <p className="mt-1 font-serif text-xs italic leading-snug text-muted-foreground">
                        “{citation.quote}”
                      </p>
                      <div className="mt-2">
                        <EvidenceButton citation={citation} />
                      </div>
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          </div>
        ) : (
          <p className="mt-3 font-serif text-sm leading-relaxed text-muted-foreground">
            No hay pasajes relacionados con «{lesson.title}». Prueba con otra fuente o desactiva la
            búsqueda en tus fuentes para responder en general.
          </p>
        )
      ) : null}

      <p className="mt-3 flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
        <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
        Todo se calcula aquí.{" "}
        <Link to="/sources" className="text-gold hover:underline">
          Fuentes
        </Link>
      </p>
    </section>
  );
}
