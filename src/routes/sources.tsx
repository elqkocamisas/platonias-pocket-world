import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  Database,
  FileSearch,
  Lock,
  MessageCircle,
  Podcast,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { CorpusList } from "@/components/corpus-list";
import { CorpusProbe } from "@/components/corpus-probe";
import { SiteShell } from "@/components/site-shell";
import { SourceUploader } from "@/components/source-uploader";
import { formatNumber } from "@/lib/format";
import { deleteLlmConsent } from "@/lib/llm-gateway.functions";
import { useLlmSession } from "@/lib/llm/hooks";
import { useRagCorpus } from "@/lib/rag-store";

export const Route = createFileRoute("/sources")({
  head: () => ({
    meta: [
      { title: "Fuentes · Sistema Lagrange" },
      {
        name: "description",
        content:
          "Sube tus textos y haz que el diálogo guiado se apoye en ellos: fragmentación, recuperación y citas locales.",
      },
      { property: "og:title", content: "Fuentes · Sistema Lagrange" },
      {
        property: "og:description",
        content:
          "Un corpus privado para que el sistema formule preguntas sobre tus propios textos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Fuentes,
});

const PASOS = [
  {
    titulo: "Sube",
    texto: "PDF, texto, Markdown, CSV, JSON o HTML. El archivo no sale de tu dispositivo.",
  },
  {
    titulo: "Fragmenta",
    texto: "El texto se divide en pasajes con solapamiento y se indexa con BM25 en el navegador.",
  },
  {
    titulo: "Pregunta",
    texto:
      "El Laboratorio recupera los pasajes más relevantes y construye la pregunta sobre ellos.",
  },
] as const;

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
          Corpus local
        </span>
        <h1 className="mt-4 font-serif text-4xl text-foreground sm:text-5xl">Tus fuentes</h1>
        <p className="mx-auto mt-4 max-w-xl font-serif text-lg leading-relaxed text-muted-foreground">
          El diálogo guiado deja de ser un espejo genérico. Sube los textos que te interpelan y el
          Sistema formulará sus preguntas sobre pasajes concretos de ellos.
        </p>
      </section>

      <section className="mt-8 rounded-xl border border-gold/25 bg-gold/5 p-4">
        <p className="flex items-start gap-2 font-mono text-[11px] leading-relaxed text-gold">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            RAG local y privado: la extracción, el índice y la recuperación ocurren en este
            navegador. Tus archivos no se envían a ningún servidor ni se guardan en tu cuenta.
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

      <CorpusProbe index={corpus.index} />

      <div className="mt-8 text-center">
        <Link
          to="/semantics"
          className="inline-flex items-center gap-2 rounded-md border border-gold/30 px-5 py-3 font-serif text-lg text-gold transition-colors hover:bg-gold/10"
        >
          Procesar con IA semántica
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <section className="mt-8 rounded-xl border border-line bg-surface p-5">
        <h2 className="flex items-center gap-2 font-serif text-2xl text-foreground">
          <Sparkles className="h-5 w-5 text-gold" aria-hidden="true" />
          Cómo funciona
        </h2>
        <ol className="mt-4 space-y-3">
          {PASOS.map((paso, index) => (
            <li key={paso.titulo} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-mono text-xs text-gold">
                {index + 1}
              </span>
              <div>
                <h3 className="font-serif text-lg text-foreground">{paso.titulo}</h3>
                <p className="font-serif text-base leading-snug text-muted-foreground">
                  {paso.texto}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          to="/dialogues"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Abrir diálogos
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to="/podcast"
          className="inline-flex items-center gap-2 rounded-md border border-gold/30 px-5 py-3 font-serif text-lg text-gold transition-colors hover:bg-gold/10"
        >
          <Podcast className="h-4 w-4" aria-hidden="true" />
          Crear podcast
        </Link>
        <Link
          to="/lab"
          className="inline-flex items-center gap-2 rounded-md border border-line px-5 py-3 font-serif text-lg text-foreground transition-colors hover:bg-accent"
        >
          Llevar al Laboratorio
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </SiteShell>
  );
}
