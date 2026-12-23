import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, Database, Headphones, LibraryBig, Lock, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { CorpusList } from "@/components/corpus-list";
import { CorpusProbe } from "@/components/corpus-probe";
import {
  PlatformSourceList,
  SOURCE_FILTERS,
  type SourceFilter,
} from "@/components/platform/platform-source-list";
import { SiteShell } from "@/components/site-shell";
import { SourceUploader } from "@/components/source-uploader";
import { LibraryAudio } from "@/components/workspace/library-audio";
import { LibraryTabs } from "@/components/workspace/surface-tabs";
import { useWorkspaceSync } from "@/components/workspace/workspace-context";
import { formatNumber } from "@/lib/format";
import { deleteLlmConsent } from "@/lib/llm-gateway.functions";
import { useLlmSession } from "@/lib/llm/hooks";
import { usePlatform } from "@/lib/platform/use-platform";
import { useRagCorpus } from "@/lib/rag-store";

export const Route = createFileRoute("/sources")({
  validateSearch: z.object({ vista: z.enum(["lista", "audio"]).optional() }),
  head: () => ({
    meta: [
      { title: "Biblioteca · Lagrange Academia" },
      {
        name: "description",
        content: "Sube tus textos y úsalos como base del tutor y de los cursos.",
      },
      { property: "og:title", content: "Biblioteca · Lagrange Academia" },
      {
        property: "og:description",
        content: "Un corpus privado para estudiar y preguntar sobre tus propios textos.",
      },
      { property: "og:type", content: "website" },
      { property: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Biblioteca,
});

function Biblioteca() {
  const corpus = useRagCorpus();
  const { vista = "lista" } = Route.useSearch();
  const { session } = useLlmSession();
  const platform = usePlatform();
  const removeConsent = useServerFn(deleteLlmConsent);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");

  const activeDocument = useMemo(
    () => corpus.documents.find((document) => document.active) ?? corpus.documents[0] ?? null,
    [corpus.documents],
  );

  useWorkspaceSync({
    document: activeDocument ? { id: activeDocument.id, name: activeDocument.name } : null,
    concept: null,
    nextReviewAt: null,
  });

  const remove = async (id: string) => {
    await corpus.remove(id);
    if (!session) return;
    try {
      await removeConsent({ data: id });
    } catch {
      toast.warning("La fuente se borró de tu dispositivo, pero no se pudo borrar su permiso.");
    }
  };

  const clear = async () => {
    const ids = corpus.documents.map((document) => document.id);
    await corpus.clear();
    if (!session || ids.length === 0) return;
    const results = await Promise.allSettled(ids.map((id) => removeConsent({ data: id })));
    if (results.some((result) => result.status === "rejected")) {
      toast.warning("Se vació tu biblioteca, pero quedaron permisos sin borrar.");
    }
  };

  return (
    <SiteShell>
      <section className="pt-6 sm:pt-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-widest text-gold">Biblioteca</p>
            <h1 className="mt-2 font-serif text-4xl text-foreground sm:text-5xl">Tus fuentes</h1>
            <p className="mt-2 max-w-xl font-serif text-base leading-relaxed text-muted-foreground">
              Sube tus apuntes una vez. El tutor los citará y el estudio sacará preguntas de ellos.
            </p>
          </div>
          <Link
            to="/sources"
            search={{ vista: "audio" }}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 font-sans text-sm font-semibold text-foreground transition-colors hover:border-gold/40 hover:text-gold"
          >
            <Headphones className="h-4 w-4" aria-hidden="true" />
            Escuchar fuentes
          </Link>
        </div>
        <LibraryTabs current={vista === "audio" ? "audio" : "lista"} />
      </section>

      <section className="mt-4 flex items-start gap-2 rounded-xl border border-gold/25 bg-gold/5 p-3 font-sans text-xs leading-relaxed text-gold">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          {platform.ready && platform.tenant
            ? `Tus fuentes se guardan en ${platform.tenant.name}. El administrador revisa el análisis antes de publicarlo.`
            : "Tus fuentes se preparan en este dispositivo. Nada se envía a un servidor."}
        </p>
      </section>

      <section className="mt-4 grid grid-cols-3 gap-3" aria-label="Resumen de la biblioteca">
        {[
          {
            label: corpus.stats.documents === 1 ? "Fuente" : "Fuentes",
            value: corpus.stats.documents,
          },
          { label: "Pasajes", value: corpus.stats.chunks },
          { label: "Caracteres", value: corpus.stats.chars },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-line bg-surface p-3 text-center"
          >
            <p className="font-serif text-2xl text-gold">{formatNumber(stat.value)}</p>
            <p className="mt-0.5 font-sans text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              {stat.label}
            </p>
          </div>
        ))}
      </section>

      {vista === "audio" ? (
        <div className="mt-6">
          <LibraryAudio documents={corpus.documents} />
        </div>
      ) : (
        <>
          <section
            id="anadir"
            className="mt-6 scroll-mt-24 rounded-2xl border border-line bg-surface p-4 sm:p-6"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/25 bg-gold/10">
                <Database className="h-5 w-5 text-gold" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-serif text-2xl text-foreground">Añadir una fuente</h2>
                <p className="mt-1 font-sans text-sm text-muted-foreground">
                  PDF, texto, Markdown, CSV, JSON o HTML. También puedes arrastrarlo.
                </p>
              </div>
            </div>
            <div className="mt-4">
              <SourceUploader corpus={corpus} />
            </div>
          </section>

          <section className="mt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">Centro</p>
                <h2 className="mt-1 font-serif text-2xl text-foreground">Fuentes del centro</h2>
                <p className="mt-1 font-sans text-sm text-muted-foreground">
                  Consulta el estado y abre el historial de cada documento.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 font-sans text-[11px] font-semibold text-muted-foreground">
                <LibraryBig className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                {corpus.documents.length} en este dispositivo
              </span>
            </div>

            <div
              role="group"
              aria-label="Filtrar fuentes por estado"
              className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {SOURCE_FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  aria-pressed={sourceFilter === filter.id}
                  onClick={() => setSourceFilter(filter.id)}
                  className={`min-h-11 shrink-0 rounded-full border px-4 py-2 font-sans text-xs font-bold transition-colors ${
                    sourceFilter === filter.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-line bg-surface text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <div className="mt-3">
              <PlatformSourceList
                filter={sourceFilter}
                onClearFilter={() => setSourceFilter("all")}
              />
            </div>
          </section>

          <details
            className="mt-6 rounded-2xl border border-line bg-surface"
            open={corpus.documents.length > 0}
          >
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 p-4">
              <span>
                <span className="block font-serif text-xl text-foreground">
                  En este dispositivo
                </span>
                <span className="mt-0.5 block font-sans text-xs text-muted-foreground">
                  {corpus.documents.length === 0
                    ? "Sin fuentes locales todavía"
                    : `${corpus.documents.length} ${
                        corpus.documents.length === 1 ? "fuente guardada" : "fuentes guardadas"
                      } para el tutor y el estudio`}
                </span>
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            </summary>
            <div className="border-t border-line p-4">
              {corpus.loading ? (
                <p className="font-serif text-sm text-muted-foreground">Cargando tus fuentes…</p>
              ) : (
                <CorpusList
                  documents={corpus.documents}
                  onToggle={corpus.toggle}
                  onRemove={remove}
                  onClear={clear}
                />
              )}
            </div>
          </details>

          <details className="mt-4 rounded-2xl border border-line bg-surface">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 p-4">
              <span>
                <span className="flex items-center gap-2 font-serif text-xl text-foreground">
                  <Search className="h-4 w-4 text-gold" aria-hidden="true" />
                  Buscar en tus fuentes
                </span>
                <span className="mt-0.5 block font-sans text-xs text-muted-foreground">
                  Comprueba qué pasajes encuentra el tutor antes de preguntar.
                </span>
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            </summary>
            <div className="border-t border-line p-4">
              <CorpusProbe index={corpus.index} />
            </div>
          </details>
        </>
      )}
    </SiteShell>
  );
}
