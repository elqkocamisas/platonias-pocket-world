import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Loader2, MessageCircle, Send, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { LearningProgress } from "@/components/learning/learning-progress";
import { LearningTabs } from "@/components/learning/learning-tabs";
import { SiteShell } from "@/components/site-shell";
import { SourceUploader } from "@/components/source-uploader";
import { EmptyState, LoadingState } from "@/components/workspace/state-panel";
import { useWorkspaceSync } from "@/components/workspace/workspace-context";
import { DISCIPLINAS } from "@/lib/lagrange";
import {
  collectingBatchFor,
  ensureLearningSession,
  latestSessionFor,
  recordLearningTurn,
  readyBatch,
} from "@/lib/learning/store";
import { useLearningState } from "@/lib/learning/use-learning";
import { composeCriticalDialogue, retrieve, tokenize } from "@/lib/rag";
import { useCorpusEnabled, useRagCorpus } from "@/lib/rag-store";

export const Route = createFileRoute("/aprender/estudio")({
  head: () => ({
    meta: [
      { title: "Estudio · Aprender · Lagrange Academia" },
      {
        name: "description",
        content: "Conversa sobre tus fuentes y avanza hacia tu examen de 40 preguntas.",
      },
    ],
  }),
  component: EstudioPage,
});

const SUGGESTIONS = [
  "¿Cuál es la idea principal del texto?",
  "¿Qué argumento se usa para defenderla?",
  "Dame un ejemplo que aparezca en el material.",
];

function conceptTagsFor(question: string): string[] {
  const words = tokenize(question)
    .filter((word) => word.length > 4)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1));
  return words.length > 0 ? words : ["General"];
}

function EstudioPage() {
  const corpus = useRagCorpus();
  const state = useLearningState();
  const [usarFuentes] = useCorpusEnabled();
  const [entrada, setEntrada] = useState("");
  const [thinking, setThinking] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const activeDocument =
    corpus.documents.find((document) => document.id === selectedDocId) ??
    corpus.documents.find((document) => document.active) ??
    corpus.documents[0] ??
    null;
  const documentId = activeDocument?.id;
  const documentName = activeDocument?.name;

  useWorkspaceSync({
    document: activeDocument ? { id: activeDocument.id, name: activeDocument.name } : null,
    concept: "Aprender · estudio",
    nextReviewAt: null,
  });

  useEffect(() => {
    let cancelled = false;
    if (!documentId || !documentName) {
      setSessionId(null);
      return;
    }
    void ensureLearningSession({
      documentId,
      documentName,
      materia: DISCIPLINAS[0]?.nombre ?? "General",
    }).then((session) => {
      if (!cancelled) setSessionId(session.id);
    });
    return () => {
      cancelled = true;
    };
  }, [documentId, documentName]);

  const session =
    (sessionId ? state.sessions.find((item) => item.id === sessionId) : undefined) ??
    latestSessionFor(state, activeDocument?.id);
  const collecting = session ? collectingBatchFor(state, session.id) : undefined;
  const ready = session
    ? state.batches
        .filter((batch) => batch.sessionId === session.id && batch.status === "ready")
        .at(-1)
    : readyBatch(state);
  const turns = useMemo(
    () => (session ? state.turns.filter((turn) => turn.sessionId === session.id) : []),
    [session, state.turns],
  );
  const turnsInBatch = collecting ? collecting.turnCount : ready ? 40 : 0;
  const hasSources = corpus.stats.activeDocuments > 0;
  const sourcesEnabled = usarFuentes && hasSources;
  const disciplina = DISCIPLINAS[0];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns.length, thinking]);

  const enviar = async () => {
    const texto = entrada.trim();
    if (!texto || thinking || !session || !activeDocument) return;
    setThinking(true);
    setEntrada("");

    try {
      let hits = sourcesEnabled ? retrieve(corpus.index, texto, { limit: 4 }) : [];
      if (sourcesEnabled && hits.length === 0) {
        hits = retrieve(corpus.index, `${texto} ${disciplina?.nombre ?? ""}`, { limit: 4 });
      }
      const result = composeCriticalDialogue(
        texto,
        disciplina ?? {
          id: "general",
          nombre: "Estudio",
          descripcion: "Estudio sobre tus materiales.",
          ambito: "General",
          dificultad: "1-3",
          tension: "30%-70%",
          reglas: [],
        },
        hits,
        turns.length,
        turns.at(-1)?.answer,
      );
      const firstCitation = result.citas[0];
      const saved = await recordLearningTurn({
        sessionId: session.id,
        question: texto,
        answer: result.texto,
        sourceDocName: firstCitation?.docName ?? activeDocument.name,
        sourceQuote: firstCitation?.quote ?? null,
        sourceChunkIds: result.hits.map((hit) => hit.chunk.id),
        conceptTags: conceptTagsFor(texto),
      });
      if (saved.readyBatchId) {
        toast.success("Tu examen está listo. Cuando quieras, haz el test de 40 preguntas.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar el intercambio.");
    } finally {
      setThinking(false);
    }
  };

  return (
    <SiteShell>
      <section className="pt-6 sm:pt-8">
        <span className="inline-block rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-sans text-[11px] font-bold uppercase tracking-widest text-gold">
          Aprender · Estudio
        </span>
        <h1 className="mt-3 font-serif text-4xl text-foreground sm:text-5xl">
          Conversa con tus fuentes
        </h1>
        <p className="mt-2 max-w-xl font-serif text-base leading-relaxed text-muted-foreground">
          Haz preguntas sobre tus apuntes. Cada intercambio cuenta para tu próximo examen.
        </p>
        <LearningTabs current="estudio" />
      </section>

      <section className="mt-5">
        <LearningProgress
          turns={turnsInBatch}
          ready={Boolean(ready)}
          documentName={activeDocument?.name ?? null}
          compact
          showAction={false}
        />
      </section>

      {corpus.loading ? (
        <LoadingState className="mt-6" label="Cargando tus fuentes…" rows={2} />
      ) : !hasSources ? (
        <div className="mt-6">
          <EmptyState
            icon={BookOpen}
            title="Primero necesitas una fuente"
            description="Sube un PDF, un texto o tus apuntes. El estudio se apoya siempre en tu material."
          />
          <div className="mt-3">
            <SourceUploader corpus={corpus} />
          </div>
          <Link
            to="/sources"
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 py-2.5 font-sans text-xs font-bold text-foreground hover:bg-accent"
          >
            Ir a la biblioteca <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
          <section className="mt-6 rounded-2xl border border-line bg-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 font-serif text-xl text-foreground">
                  <MessageCircle className="h-4 w-4 text-gold" aria-hidden="true" />
                  {activeDocument?.name}
                </h2>
                <p className="mt-1 font-sans text-xs text-muted-foreground">
                  {sourcesEnabled
                    ? "El tutor buscará en tus pasajes y citará la fuente."
                    : "Las fuentes están desactivadas: las respuestas serán generales."}
                </p>
              </div>
              <span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-sans text-[11px] font-bold text-gold">
                {turnsInBatch}/40
              </span>
            </div>

            {corpus.documents.length > 1 ? (
              <label className="mt-3 block">
                <span className="font-sans text-[11px] font-semibold text-muted-foreground">
                  Fuente de esta conversación
                </span>
                <select
                  value={activeDocument?.id ?? ""}
                  onChange={(event) => setSelectedDocId(event.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 font-serif text-base text-foreground outline-none focus:border-gold/50"
                >
                  {corpus.documents.map((document) => (
                    <option key={document.id} value={document.id}>
                      {document.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <div className="mt-5 space-y-4">
              {turns.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line bg-background p-4">
                  <p className="flex items-center gap-2 font-serif text-lg text-foreground">
                    <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
                    Empieza con una pregunta sencilla
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => setEntrada(suggestion)}
                        className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-3 py-2 text-left font-sans text-xs font-semibold text-muted-foreground hover:bg-accent hover:text-foreground"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {turns.map((turn) => (
                <div key={turn.id} className="space-y-2">
                  <div className="ml-auto max-w-[92%] rounded-2xl rounded-br-md bg-primary px-4 py-3 text-primary-foreground">
                    <p className="font-sans text-sm leading-relaxed">{turn.question}</p>
                  </div>
                  <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-line bg-background px-4 py-3">
                    <p className="font-serif text-base leading-relaxed text-foreground">
                      {turn.answer}
                    </p>
                    {turn.sourceQuote ? (
                      <p className="mt-2 border-l-2 border-gold/40 pl-3 font-serif text-xs leading-relaxed text-muted-foreground">
                        «{turn.sourceQuote}» · {turn.sourceDocName}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}

              {thinking ? (
                <div className="flex items-center gap-2 font-sans text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Buscando en tus fuentes…
                </div>
              ) : null}
              <div ref={bottomRef} />
            </div>

            <form
              className="mt-5 flex items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void enviar();
              }}
            >
              <label className="min-w-0 flex-1">
                <span className="sr-only">Tu pregunta</span>
                <textarea
                  value={entrada}
                  onChange={(event) => setEntrada(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void enviar();
                    }
                  }}
                  rows={2}
                  placeholder="Escribe una pregunta sobre el material…"
                  className="min-h-11 w-full resize-none rounded-xl border border-input bg-background px-3 py-2.5 font-serif text-base text-foreground outline-none focus:border-gold/50"
                />
              </label>
              <button
                type="submit"
                disabled={!entrada.trim() || thinking}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                aria-label="Enviar pregunta"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </section>

          {ready ? (
            <section className="mt-4 rounded-2xl border border-gold/40 bg-gold/5 p-5">
              <p className="font-serif text-2xl text-foreground">Tu examen está listo</p>
              <p className="mt-1 font-sans text-sm text-muted-foreground">
                Has completado 40 intercambios. El test tiene 40 preguntas y 3 opciones.
              </p>
              <Link
                to="/aprender/examen"
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-xs font-bold text-primary-foreground"
              >
                Hacer el examen <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </section>
          ) : null}
        </>
      )}
    </SiteShell>
  );
}
