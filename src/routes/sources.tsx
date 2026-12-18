import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, BookOpen, Database, FileSearch, Lock } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";

import { CorpusList } from "@/components/corpus-list";
import { SiteShell } from "@/components/site-shell";
import { SourceUploader } from "@/components/source-uploader";
import { formatNumber } from "@/lib/format";
import { deleteLlmConsent } from "@/lib/llm-gateway.functions";
import { useLlmSession } from "@/lib/llm/hooks";
import { useRagCorpus } from "@/lib/rag-store";

export const Route = createFileRoute("/sources")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/auth", search: { redirect: location.href } });
    }
  },
  head: () => ({
    meta: [
      { title: "Fuentes · Lagrange Workspace" },
      {
        name: "description",
        content: "Sube tus textos y prepara el corpus que usarán tus diálogos.",
      },
      { property: "og:title", content: "Fuentes · Lagrange Workspace" },
      {
        property: "og:description",
        content: "Un corpus privado para conversar sobre tus propios textos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Fuentes,
});

function Fuentes() {
  const corpus = useRagCorpus();
  const { session } = useLlmSession();
  const removeConsent = useServerFn(deleteLlmConsent);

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
      <section className="pt-10 text-center">
        <span className="inline-block rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-gold">
          Espacio de trabajo
        </span>
        <h1 className="mt-4 font-serif text-4xl text-foreground sm:text-5xl">Fuentes</h1>
        <p className="mx-auto mt-4 max-w-xl font-serif text-lg leading-relaxed text-muted-foreground">
          Sube los textos que quieres trabajar. Se extraen, fragmentan e indexan en tu navegador.
          Después podrás conversar con ellos en Diálogos.
        </p>
      </section>

      <section className="mt-8 rounded-xl border border-gold/25 bg-gold/5 p-4">
        <p className="flex items-start gap-2 font-mono text-[11px] leading-relaxed text-gold">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            El corpus es local: la extracción, el índice y la recuperación ocurren en este
            navegador. Tus archivos no se envían a ningún servidor.
          </span>
        </p>
      </section>

      <section className="mt-6 grid grid-cols-3 gap-3">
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

      <section className="mt-8">
        <h2 className="flex items-center gap-2 font-serif text-2xl text-foreground">
          <Database className="h-5 w-5 text-gold" aria-hidden="true" />
          Añadir al corpus
        </h2>
        <div className="mt-4">
          <SourceUploader corpus={corpus} />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="flex items-center gap-2 font-serif text-2xl text-foreground">
          <FileSearch className="h-5 w-5 text-gold" aria-hidden="true" />
          Fuentes indexadas
        </h2>
        <div className="mt-4">
          {corpus.loading ? (
            <p className="font-serif text-muted-foreground">Cargando tu corpus local…</p>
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

      <div className="mt-8 text-center">
        <Link
          to="/dialogues"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Abrir diálogos
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <section className="mt-8 rounded-xl border border-line bg-surface p-5">
        <h2 className="flex items-center gap-2 font-serif text-2xl text-foreground">
          <BookOpen className="h-5 w-5 text-gold" aria-hidden="true" />
          Cómo funciona
        </h2>
        <ol className="mt-4 space-y-3">
          {[
            [
              "Sube",
              "PDF, texto, Markdown, CSV, JSON o HTML. El archivo no sale de tu dispositivo.",
            ],
            ["Fragmenta", "El texto se divide en pasajes y se indexa con BM25 en el navegador."],
            ["Conversa", "Diálogos recupera los pasajes más relevantes y cita lo que ha leído."],
          ].map(([title, text], index) => (
            <li key={title} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-mono text-xs text-gold">
                {index + 1}
              </span>
              <div>
                <h3 className="font-serif text-lg text-foreground">{title}</h3>
                <p className="font-serif text-base leading-snug text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </SiteShell>
  );
}
