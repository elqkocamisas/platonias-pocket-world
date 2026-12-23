import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Check,
  Database,
  Loader2,
  MessageCircle,
  Podcast,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";

import { SiteShell } from "@/components/site-shell";
import { SourceUploader } from "@/components/source-uploader";
import { EmptyState, LoadingState } from "@/components/workspace/state-panel";
import { EvidenceButton } from "@/components/workspace/evidence-sheet";
import { TutorTabs } from "@/components/workspace/surface-tabs";
import { useWorkspaceSync } from "@/components/workspace/workspace-context";
import { saveMyDialogue } from "@/lib/account.functions";
import { formatNumber } from "@/lib/format";
import { DISCIPLINAS } from "@/lib/lagrange";
import { useLlmSession } from "@/lib/llm/hooks";
import { composeCriticalDialogue, retrieve, type RagCitation } from "@/lib/rag";
import { useCorpusEnabled, useRagCorpus } from "@/lib/rag-store";

export const Route = createFileRoute("/dialogues")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/auth", search: { redirect: location.href } });
    }
  },
  head: () => ({
    meta: [
      { title: "Tutor · Lagrange Academia" },
      {
        name: "description",
        content: "Conversa con tus fuentes y guarda los diálogos en tu cuenta.",
      },
      { property: "og:title", content: "Tutor · Lagrange Academia" },
      {
        property: "og:description",
        content: "Un diálogo sencillo sobre tus propios textos.",
      },
      { property: "og:type", content: "website" },
      { property: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DialoguesPage,
});

type Turno = {
  autor: "tu" | "oraculo";
  texto: string;
  citas?: RagCitation[];
  recuperados?: number;
  fuentes?: number;
};

const SUGGESTIONS = [
  "¿Cuál es la idea principal del texto?",
  "¿Qué argumento se usa para defenderla?",
  "Resume el argumento en una frase.",
];

function DialoguesPage() {
  const corpus = useRagCorpus();
  const activeDocument =
    corpus.documents.find((document) => document.active) ?? corpus.documents[0] ?? null;
  useWorkspaceSync({
    document: activeDocument ? { id: activeDocument.id, name: activeDocument.name } : null,
    concept: "Tutor",
    nextReviewAt: null,
  });
  const { session } = useLlmSession();
  const [usarFuentes, setUsarFuentes] = useCorpusEnabled();
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [entrada, setEntrada] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [thinking, setThinking] = useState(false);
  const saveDialogue = useServerFn(saveMyDialogue);
  const queryClient = useQueryClient();

  const disciplina = DISCIPLINAS[0];
  if (!disciplina) return null;

  const systemTurns = turnos.filter((turno) => turno.autor === "oraculo").length;
  const lastSystem = [...turnos].reverse().find((turno) => turno.autor === "oraculo")?.texto;
  const hasSources = corpus.stats.activeDocuments > 0;
  const sourcesEnabled = usarFuentes && hasSources;

  const enviar = () => {
    const texto = entrada.trim();
    if (!texto || thinking) return;

    setThinking(true);
    setEntrada("");
    setSaved(false);

    window.setTimeout(() => {
      try {
        let hits = sourcesEnabled ? retrieve(corpus.index, texto, { limit: 4 }) : [];
        if (sourcesEnabled && hits.length === 0) {
          hits = retrieve(corpus.index, `${texto} ${disciplina.nombre} ${disciplina.descripcion}`, {
            limit: 4,
          });
        }

        const result = composeCriticalDialogue(texto, disciplina, hits, systemTurns, lastSystem);
        const fuentes = new Set(result.hits.map((hit) => hit.chunk.docId)).size;

        setTurnos((prev) => [
          ...prev,
          { autor: "tu", texto },
          {
            autor: "oraculo",
            texto: result.texto,
            citas: result.citas,
            recuperados: result.hits.length,
            fuentes,
          },
        ]);
      } finally {
        setThinking(false);
      }
    }, 220);
  };

  const guardar = async () => {
    if (!session) {
      toast.error("Inicia sesión para guardar el diálogo en tu cuenta.");
      return;
    }
    if (turnos.length < 2) return;

    setSaving(true);
    try {
      const first = turnos.find((turno) => turno.autor === "tu")?.texto ?? "Diálogo";
      await saveDialogue({
        data: {
          title: first.slice(0, 120),
          philosophy_id: disciplina.id,
          turns: turnos.map(({ autor, texto }) => ({ autor, texto })),
        },
      });
      setSaved(true);
      await queryClient.invalidateQueries({ queryKey: ["my-dialogues"] });
      toast.success("Diálogo guardado en tu cuenta.");
    } catch {
      toast.error("No se pudo guardar el diálogo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SiteShell>
      <section className="pt-6 sm:pt-8">
        <span className="inline-block rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-sans text-[11px] font-bold uppercase tracking-widest text-gold">
          Tutor
        </span>
        <h1 className="mt-3 font-serif text-4xl text-foreground sm:text-5xl">
          Pregunta a tus fuentes
        </h1>
        <p className="mt-2 max-w-xl font-serif text-base leading-relaxed text-muted-foreground">
          Escribe una idea o una duda. El tutor buscará en tus apuntes y te responderá con citas.
        </p>
        <div className="flex justify-start">
          <TutorTabs current="dialogo" />
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-xl text-foreground">
              <Database className="h-4 w-4 text-gold" aria-hidden="true" />
              Fuentes para esta conversación
            </h2>
            <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">
              Elige qué documentos puede consultar el tutor.
            </p>
          </div>
          {hasSources ? (
            <button
              type="button"
              role="switch"
              aria-checked={usarFuentes}
              onClick={() => setUsarFuentes(!usarFuentes)}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-background px-3 py-2 font-sans text-xs font-bold text-foreground transition-colors hover:bg-accent"
            >
              <span
                className={`relative inline-block h-5 w-9 shrink-0 rounded-full transition-colors ${
                  usarFuentes ? "bg-gold/40" : "bg-accent"
                }`}
                aria-hidden="true"
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full transition-transform ${
                    usarFuentes ? "translate-x-4 bg-gold" : "translate-x-0 bg-muted-foreground"
                  }`}
                />
              </span>
              {usarFuentes ? "Buscar en mis fuentes" : "Preguntas generales"}
            </button>
          ) : null}
        </div>

        {corpus.loading ? (
          <LoadingState label="Cargando tus fuentes…" rows={1} variant="inline" className="mt-3" />
        ) : hasSources ? (
          <>
            <p className="mt-2 font-sans text-xs font-semibold text-muted-foreground">
              {`${formatNumber(corpus.stats.activeDocuments)} ${
                corpus.stats.activeDocuments === 1 ? "fuente activa" : "fuentes activas"
              } · ${formatNumber(corpus.stats.chunks)} pasajes`}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {corpus.documents.map((document) => (
                <button
                  key={document.id}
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
              ))}
            </div>
          </>
        ) : (
          <div className="mt-3">
            <EmptyState
              compact
              icon={Database}
              title="Todavía no hay fuentes"
              description="Sube un texto para que el tutor pueda citarlo."
            />
            <div className="mt-3">
              <SourceUploader corpus={corpus} compact />
            </div>
          </div>
        )}
      </section>

      <section className="mt-6 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-serif text-2xl text-foreground">
            <MessageCircle className="h-5 w-5 text-gold" aria-hidden="true" />
            Conversación
          </h2>
          {turnos.length > 0 ? (
            <p className="font-sans text-xs font-semibold text-muted-foreground">
              {turnos.filter((turno) => turno.autor === "tu").length} preguntas
            </p>
          ) : null}
        </div>

        {turnos.length === 0 && !thinking ? (
          <div className="mt-4">
            <EmptyState
              compact
              icon={Sparkles}
              title="Empieza con una pregunta"
              description="Puedes escribir la tuya o probar una de estas ideas."
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setEntrada(suggestion)}
                  className="min-h-11 rounded-full border border-line bg-background px-3 py-2 font-sans text-xs font-semibold text-muted-foreground transition-colors hover:border-gold/40 hover:text-gold"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ul className="mt-4 space-y-3" aria-live="polite">
            {turnos.map((turno, i) => (
              <li
                key={i}
                className={`flex ${turno.autor === "tu" ? "justify-end" : "justify-start"}`}
              >
                <article
                  className={`max-w-[92%] rounded-2xl border p-3 font-serif text-base leading-relaxed sm:max-w-[80%] ${
                    turno.autor === "tu"
                      ? "border-line bg-background text-foreground"
                      : "border-gold/25 bg-gold/5 text-foreground"
                  }`}
                >
                  <p className="font-sans text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    {turno.autor === "tu" ? "Tú" : "Tutor"}
                  </p>
                  <p className="mt-1">{turno.texto}</p>

                  {turno.autor === "oraculo" && turno.citas && turno.citas.length > 0 ? (
                    <details className="mt-2 border-t border-gold/20 pt-2">
                      <summary className="flex min-h-11 cursor-pointer items-center font-sans text-xs font-bold text-gold">
                        Ver citas ({turno.citas.length})
                      </summary>
                      <ul className="mt-2 space-y-2">
                        {turno.citas.map((cita, index) => (
                          <li
                            key={`${cita.docId}-${index}`}
                            className="rounded-xl border border-gold/15 bg-surface/70 p-2.5"
                          >
                            <p className="font-sans text-[10px] font-bold uppercase tracking-widest text-gold">
                              {cita.docName}
                            </p>
                            <p className="mt-1 font-serif text-sm italic leading-snug text-muted-foreground">
                              “{cita.quote}”
                            </p>
                            <div className="mt-2">
                              <EvidenceButton citation={cita} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                </article>
              </li>
            ))}
            {thinking ? (
              <li className="flex justify-start">
                <p
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-2 rounded-2xl border border-gold/25 bg-gold/5 px-3 py-2.5 font-sans text-sm text-muted-foreground"
                >
                  <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden="true" />
                  {sourcesEnabled ? "Buscando en tus apuntes…" : "Pensando…"}
                </p>
              </li>
            ) : null}
          </ul>
        )}

        <form
          className="mt-5"
          onSubmit={(event) => {
            event.preventDefault();
            enviar();
          }}
        >
          <label htmlFor="dialogue-input" className="sr-only">
            Tu pregunta para el tutor
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="dialogue-input"
              value={entrada}
              onChange={(event) => setEntrada(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  enviar();
                }
              }}
              disabled={thinking}
              placeholder={sourcesEnabled ? "Escribe una idea o una duda…" : "Escribe tu pregunta…"}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 py-2.5 font-serif text-base text-foreground outline-none placeholder:text-muted-foreground focus:border-gold/50 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={thinking || !entrada.trim()}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 font-sans text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {thinking ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
              )}
              {thinking ? "Buscando…" : turnos.length === 0 ? "Comenzar" : "Preguntar"}
            </button>
          </div>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void guardar()}
            disabled={saving || turnos.length < 2}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-gold/30 px-3 py-2 font-sans text-xs font-bold text-gold transition-colors hover:bg-gold/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? "Guardando…" : "Guardar en mi cuenta"}
          </button>
          {turnos.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setTurnos([]);
                setSaved(false);
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line px-3 py-2 font-sans text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Nuevo diálogo
            </button>
          ) : null}
          {saved ? (
            <Link
              to="/podcast"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-gold/30 px-3 py-2 font-sans text-xs font-bold text-gold transition-colors hover:bg-gold/10"
            >
              <Podcast className="h-3.5 w-3.5" aria-hidden="true" />
              Escuchar en Podcast
            </Link>
          ) : null}
        </div>

        <p className="mt-3 font-sans text-[11px] leading-relaxed text-muted-foreground">
          {sourcesEnabled
            ? "La búsqueda se hace en tu dispositivo. Tus fuentes no salen de aquí."
            : hasSources
              ? "La búsqueda en fuentes está desactivada. El tutor responderá con preguntas generales."
              : "Sube una fuente para que el tutor pueda citar tus apuntes."}
        </p>
        {!session ? (
          <p className="mt-1 font-sans text-[11px] text-muted-foreground">
            Inicia sesión para guardar el diálogo en tu cuenta.
          </p>
        ) : null}
      </section>
    </SiteShell>
  );
}
