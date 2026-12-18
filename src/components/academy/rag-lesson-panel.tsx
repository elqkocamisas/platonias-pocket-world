import { Link } from "@tanstack/react-router";
import { Database, Lock, Search } from "lucide-react";

import { SourceUploader } from "@/components/source-uploader";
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

  return (
    <section className="mt-6 rounded-xl border border-gold/25 bg-gold/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-serif text-lg text-foreground">
          <Database className="h-4 w-4 text-gold" aria-hidden="true" />
          Mayéutica sobre tus fuentes
        </h2>
        <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-gold">
          RAG local
        </span>
      </div>

      {corpus.loading ? (
        <p className="mt-3 font-mono text-xs text-muted-foreground">Cargando tu corpus local…</p>
      ) : hasSources ? (
        <>
          <p className="mt-2 font-serif text-sm leading-relaxed text-muted-foreground">
            {`${formatNumber(corpus.stats.activeDocuments)} ${
              corpus.stats.activeDocuments === 1 ? "fuente activa" : "fuentes activas"
            } · ${formatNumber(corpus.stats.chunks)} fragmentos. Este módulo buscará pasajes relacionados con «${lesson.title}» y te pedirá responder sobre ellos.`}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              onClick={() => onEnabledChange(!enabled)}
              className="inline-flex items-center gap-2 rounded-md border border-line bg-background px-3 py-2 font-mono text-xs text-foreground transition-colors hover:bg-accent"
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
              {enabled ? "Fundamentar este módulo" : "Pregunta general"}
            </button>
            <Link to="/sources" className="font-mono text-xs text-gold hover:underline">
              Gestionar fuentes
            </Link>
          </div>

          {enabled ? (
            citations.length > 0 ? (
              <div className="mt-4">
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-gold">
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  {`Pasajes recuperados · ${hits.length} ${
                    hits.length === 1 ? "fragmento" : "fragmentos"
                  }`}
                </p>
                <ul className="mt-2 space-y-2">
                  {citations.map((citation, index) => (
                    <li
                      key={`${citation.docId}-${index}`}
                      className="rounded-md border border-gold/15 bg-background/80 p-2.5"
                    >
                      <p className="font-mono text-[10px] text-gold">
                        {citation.docName} · relevancia {citation.score.toFixed(2)}
                      </p>
                      <p className="mt-1 font-serif text-sm italic leading-snug text-muted-foreground">
                        “{citation.quote}”
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="mt-3 rounded-md border border-line bg-background p-3 font-serif text-sm text-muted-foreground">
                No hay pasajes suficientemente relacionados con este módulo. Prueba a subir un texto
                más cercano al tema o desactiva la fundamentación para responder en general.
              </p>
            )
          ) : null}

          <p className="mt-3 flex items-start gap-1.5 font-mono text-[10px] leading-relaxed text-muted-foreground">
            <Lock className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
            La búsqueda y las citas se calculan en este dispositivo. Tus archivos no se envían al
            servidor.
          </p>
        </>
      ) : (
        <>
          <p className="mt-2 font-serif text-sm leading-relaxed text-muted-foreground">
            Sube un texto para que este módulo recupere pasajes concretos y la mayéutica deje de ser
            una pregunta abstracta.
          </p>
          <div className="mt-3">
            <SourceUploader corpus={corpus} compact />
          </div>
        </>
      )}
    </section>
  );
}
