import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Database, Loader2, MessageCircle, Podcast, RotateCcw, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";

import { SiteShell } from "@/components/site-shell";
import { SourceUploader } from "@/components/source-uploader";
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
      { title: "Diálogos · Lagrange Academia" },
      {
        name: "description",
        content: "Conversa con tus fuentes y guarda los diálogos en tu cuenta.",
      },
      { property: "og:title", content: "Diálogos · Lagrange Workspace" },
      {
        property: "og:description",
        content: "Un diálogo sencillo sobre tus propios textos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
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

function DialoguesPage() {
  const corpus = useRagCorpus();
  const activeDocument =
    corpus.documents.find((document) => document.active) ?? corpus.documents[0] ?? null;
  useWorkspaceSync({
    document: activeDocument ? { id: activeDocument.id, name: activeDocument.name } : null,
    concept: "Tutor · diálogo",
    nextReviewAt: null,
  });
  const { session } = useLlmSession();
  const [usarFuentes, setUsarFuentes] = useCorpusEnabled();
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [entrada, setEntrada] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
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
    if (!texto) return;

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
    setEntrada("");
    setSaved(false);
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
      <section className="pt-10 text-center">
        <span className="inline-block rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-gold">
          Tutor
        </span>
        <h1 className="mt-4 font-serif text-4xl text-foreground sm:text-5xl">Diálogos</h1>
        <p className="mx-auto mt-3 max-w-xl font-serif text-base leading-relaxed text-muted-foreground">
          Pregunta sobre tus fuentes. Cada respuesta cita los pasajes que usa.
        </p>
        <div className="flex justify-center">
          <TutorTabs current="dialogo" />
        </div>
      </section>

      <section className="mt-8 rounded-xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-serif text-xl text-foreground">
            <Database className="h-4 w-4 text-gold" aria-hidden="true" />
            Fuentes
          </h2>
        </div>

        {corpus.loading ? (
          <p className="mt-3 flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Cargando tu corpus local…
          </p>
        ) : hasSources ? (
          <>
            <p className="mt-2 font-mono text-xs text-muted-foreground">
              {`${formatNumber(corpus.stats.activeDocuments)} ${
                corpus.stats.activeDocuments === 1 ? "fuente activa" : "fuentes activas"
              } · ${formatNumber(corpus.stats.chunks)} fragmentos`}
            </p>
            <button
              type="button"
              role="switch"
              aria-checked={usarFuentes}
              onClick={() => setUsarFuentes(!usarFuentes)}
              className="mt-4 inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 font-mono text-xs text-foreground transition-colors hover:bg-accent"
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
              {usarFuentes ? "Diálogo sobre mis fuentes" : "Preguntas generales"}
            </button>
          </>
        ) : (
          <>
            <p className="mt-2 font-serif text-sm leading-relaxed text-muted-foreground">
              Sin fuentes. Sube un texto para que el tutor pueda citarlo.
            </p>
            <div className="mt-4">
              <SourceUploader corpus={corpus} compact />
            </div>
          </>
        )}
      </section>

      <section className="mt-8 rounded-xl border border-line bg-surface p-5">
        <h2 className="flex items-center gap-2 font-serif text-2xl text-foreground">
          <MessageCircle className="h-5 w-5 text-gold" aria-hidden="true" />
          Conversación
        </h2>

        {turnos.length > 0 ? (
          <ul className="mt-5 space-y-3" aria-live="polite">
            {turnos.map((turno, i) => (
              <li
                key={i}
                className={`rounded-lg border p-3 font-serif text-base leading-snug ${
                  turno.autor === "tu"
                    ? "ml-6 border-line bg-background text-foreground"
                    : "mr-6 border-gold/25 bg-background text-gold"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 flex-1">{turno.texto}</p>
                  {turno.autor === "oraculo" && turno.citas && turno.citas.length > 0 ? (
                    <span className="shrink-0 rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-gold">
                      RAG
                    </span>
                  ) : null}
                </div>

                {turno.autor === "oraculo" && turno.citas && turno.citas.length > 0 ? (
                  <details className="mt-2 border-t border-gold/20 pt-2">
                    <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-widest text-gold/80">
                      {`Fundamento: ${turno.recuperados ?? turno.citas.length} fragmentos de ${
                        turno.fuentes ?? 1
                      } ${(turno.fuentes ?? 1) === 1 ? "fuente" : "fuentes"}`}
                    </summary>
                    <ul className="mt-2 space-y-2">
                      {turno.citas.map((cita, index) => (
                        <li
                          key={`${cita.docId}-${index}`}
                          className="rounded-md border border-gold/15 bg-surface/60 p-2"
                        >
                          <p className="font-mono text-[10px] text-gold">
                            {cita.docName} · relevancia {cita.score.toFixed(2)}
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
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 font-serif text-base leading-relaxed text-muted-foreground">
            Escribe una afirmación o una pregunta para empezar.
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <input
            value={entrada}
            onChange={(event) => setEntrada(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") enviar();
            }}
            placeholder={sourcesEnabled ? "Di lo que crees sobre tus fuentes" : "Di lo que crees"}
            aria-label="Tu afirmación para el diálogo"
            className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2.5 font-serif text-base text-foreground outline-none placeholder:text-muted-foreground focus:border-gold/50"
          />
          <button
            type="button"
            onClick={enviar}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2.5 font-mono text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            {turnos.length === 0 ? "Comenzar diálogo" : "Preguntar"}
          </button>
        </div>

        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void guardar()}
            disabled={saving || turnos.length < 2}
            className="inline-flex items-center gap-1.5 rounded-md border border-gold/30 px-3 py-2 font-mono text-xs text-gold transition-colors hover:bg-gold/10 disabled:cursor-not-allowed disabled:opacity-40"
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
              className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-2 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Nuevo diálogo
            </button>
          ) : null}
          {saved ? (
            <Link
              to="/podcast"
              className="inline-flex items-center gap-1.5 rounded-md border border-gold/30 px-3 py-2 font-mono text-xs text-gold transition-colors hover:bg-gold/10"
            >
              <Podcast className="h-3.5 w-3.5" aria-hidden="true" />
              Escuchar en Podcast
            </Link>
          ) : null}
        </div>

        <p className="mt-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
          {sourcesEnabled
            ? "RAG local: las fuentes no salen de este navegador."
            : hasSources
              ? "El diálogo sobre fuentes está desactivado."
              : "Preguntas generales hasta que subas una fuente."}
        </p>
        {!session ? (
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">
            Inicia sesión para guardar el diálogo en tu cuenta.
          </p>
        ) : null}
      </section>
    </SiteShell>
  );
}
