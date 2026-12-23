import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Database, FileSearch, Lock } from "lucide-react";
import { useMemo } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { CorpusList } from "@/components/corpus-list";
import { CorpusProbe } from "@/components/corpus-probe";
import { PlatformSourceList } from "@/components/platform/platform-source-list";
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
      { name: "twitter:card", content: "summary_large_image" },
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
      toast.warning("La fuente se borró localmente, pero no se pudo borrar su consentimiento.");
    }
  };

  const clear = async () => {
    const ids = corpus.documents.map((document) => document.id);
    await corpus.clear();
    if (!session || ids.length === 0) return;
    const results = await Promise.allSettled(ids.map((id) => removeConsent({ data: id })));
    if (results.some((result) => result.status === "rejected")) {
      toast.warning("El corpus se vació localmente, pero quedaron consentimientos sin borrar.");
    }
  };

  return (
    <SiteShell>
      <section className="pt-8 sm:pt-10">
        <p className="font-mono text-[11px] uppercase tracking-widest text-gold">Biblioteca</p>
        <h1 className="mt-2 font-serif text-4xl text-foreground sm:text-5xl">Biblioteca</h1>
        <p className="mt-2 max-w-xl font-serif text-base leading-relaxed text-muted-foreground">
          Tus fuentes son el contexto del tutor y del estudio. Lista, mapa o audio por fuente.
        </p>
        <LibraryTabs current={vista === "audio" ? "audio" : "lista"} />
      </section>

      <section className="mt-4 flex items-start gap-2 rounded-xl border border-gold/25 bg-gold/5 p-3 font-mono text-[11px] leading-relaxed text-gold">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          {platform.ready && platform.tenant
            ? `La fuente se guarda en ${platform.tenant.name} y se analiza automáticamente. El tutor superior audita el resultado antes de publicarlo.`
            : "El texto se extrae e indexa en este navegador. No se envía a ningún servidor."}
        </p>
      </section>

      <section className="mt-4 grid grid-cols-3 gap-3">
        {[
          {
            label: corpus.stats.documents === 1 ? "Fuente" : "Fuentes",
            value: corpus.stats.documents,
          },
          { label: "Fragmentos", value: corpus.stats.chunks },
          { label: "Caracteres", value: corpus.stats.chars },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-line bg-surface p-3 text-center"
          >
            <p className="font-serif text-2xl text-gold">{formatNumber(stat.value)}</p>
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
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
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <section
              id="anadir"
              className="scroll-mt-40 rounded-xl border border-line bg-surface p-4"
            >
              <h2 className="flex items-center gap-2 font-serif text-xl text-foreground">
                <Database className="h-4 w-4 text-gold" aria-hidden="true" />
                Añadir
              </h2>
              <p className="mt-1 font-sans text-xs text-muted-foreground">
                PDF, texto, Markdown, CSV, JSON o HTML.
              </p>
              <div className="mt-4">
                <SourceUploader corpus={corpus} />
              </div>
            </section>

            <section className="rounded-xl border border-line bg-surface p-4">
              <h2 className="flex items-center gap-2 font-serif text-xl text-foreground">
                <FileSearch className="h-4 w-4 text-gold" aria-hidden="true" />
                Indexadas en este dispositivo
              </h2>
              <div className="mt-3">
                {corpus.loading ? (
                  <p className="font-serif text-sm text-muted-foreground">Cargando…</p>
                ) : (
                  <CorpusList
                    documents={corpus.documents}
                    onToggle={corpus.toggle}
                    onRemove={remove}
                    onClear={clear}
                  />
                )}
              </div>
            </section>
          </div>

          <section className="mt-6 rounded-xl border border-line bg-surface p-4">
            <h2 className="flex items-center gap-2 font-serif text-xl text-foreground">
              <Database className="h-4 w-4 text-gold" aria-hidden="true" />
              Expedientes del centro
            </h2>
            <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">
              Fuentes guardadas en servidor, análisis IA y estado de auditoría.
            </p>
            <div className="mt-4">
              <PlatformSourceList />
            </div>
          </section>

          <CorpusProbe index={corpus.index} />
        </>
      )}
    </SiteShell>
  );
}
