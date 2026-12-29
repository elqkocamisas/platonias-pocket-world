import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  ChartNoAxesCombined,
  ListChecks,
  MessageCircle,
  RotateCcw,
} from "lucide-react";
import { useEffect, useState } from "react";

import { SiteShell } from "@/components/site-shell";
import { LearningProgress } from "@/components/learning/learning-progress";
import { useWorkspaceSync } from "@/components/workspace/workspace-context";
import { buildTutorSummary } from "@/lib/learning/report";
import {
  collectingBatchFor,
  dueReviewItems,
  latestSessionFor,
  readyBatch,
  saveLearningAlias,
  touchLearningProfile,
} from "@/lib/learning/store";
import { useLearningState } from "@/lib/learning/use-learning";
import { useRagCorpus } from "@/lib/rag-store";

export const Route = createFileRoute("/aprender/")({
  head: () => ({
    meta: [
      { title: "Aprender · Lagrange Academia" },
      {
        name: "description",
        content: "Tu recorrido de aprendizaje: fuentes, estudio, examen, repaso y progreso.",
      },
    ],
  }),
  component: AprenderPage,
});

function AprenderPage() {
  const corpus = useRagCorpus();
  const state = useLearningState();
  const [alias, setAlias] = useState(state.profile.alias);
  const activeDocument =
    corpus.documents.find((document) => document.active) ?? corpus.documents[0] ?? null;
  useWorkspaceSync({
    document: activeDocument ? { id: activeDocument.id, name: activeDocument.name } : null,
    concept: "Aprender",
    nextReviewAt: null,
  });

  useEffect(() => {
    void touchLearningProfile();
  }, []);

  useEffect(() => {
    setAlias(state.profile.alias);
  }, [state.profile.alias]);

  const session = latestSessionFor(state, activeDocument?.id);
  const collecting = session ? collectingBatchFor(state, session.id) : undefined;
  const ready = session
    ? state.batches
        .filter((batch) => batch.sessionId === session.id && batch.status === "ready")
        .at(-1)
    : readyBatch(state);
  const turns = collecting ? collecting.turnCount : ready ? 40 : 0;
  const due = dueReviewItems(state).length;
  const summary = buildTutorSummary(state);
  const hasSources = corpus.stats.activeDocuments > 0;

  return (
    <SiteShell>
      <section className="pt-6 sm:pt-8">
        <span className="inline-block rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-sans text-[11px] font-bold uppercase tracking-widest text-gold">
          Aprender
        </span>
        <h1 className="mt-3 max-w-2xl font-serif text-4xl text-foreground sm:text-5xl">
          Un paso cada vez
        </h1>
        <p className="mt-2 max-w-xl font-serif text-base leading-relaxed text-muted-foreground">
          Sube tus apuntes, conversa sobre ellos y comprueba lo que has aprendido. Sin ruido y sin
          saltos.
        </p>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <LearningProgress
          turns={turns}
          ready={Boolean(ready)}
          documentName={session?.documentName ?? activeDocument?.name ?? null}
        />

        <div className="rounded-2xl border border-line bg-surface p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold">Tu espacio</p>
          <label className="mt-3 block">
            <span className="font-serif text-lg text-foreground">¿Cómo te llamas?</span>
            <span className="mt-1 block font-sans text-xs text-muted-foreground">
              Es opcional. Solo sirve para saludarte.
            </span>
            <input
              value={alias}
              onChange={(event) => setAlias(event.target.value)}
              onBlur={() => void saveLearningAlias(alias)}
              placeholder="Tu alias"
              className="mt-3 min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 font-serif text-base text-foreground outline-none focus:border-gold/50"
            />
          </label>
          <p className="mt-3 rounded-xl border border-gold/20 bg-gold/5 p-3 font-sans text-[11px] leading-relaxed text-muted-foreground">
            Tu progreso vive en este dispositivo. Si quieres recuperarlo en otro, vincula tu correo
            desde{" "}
            <Link to="/auth" search={{ redirect: "/aprender" }} className="font-bold text-gold">
              tu cuenta
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link
          to="/aprender/estudio"
          className="group rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-gold/40 hover:bg-accent/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold/25 bg-background">
            <MessageCircle className="h-5 w-5 text-gold" aria-hidden="true" />
          </span>
          <span className="mt-4 block font-serif text-2xl text-foreground">Estudio</span>
          <span className="mt-1 block font-sans text-sm leading-relaxed text-muted-foreground">
            Pregunta y responde sobre tus fuentes. Cada intercambio cuenta para el examen.
          </span>
          <span className="mt-4 inline-flex items-center gap-1 font-sans text-xs font-bold text-primary">
            Seguir estudiando <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>

        <Link
          to="/aprender/examen"
          className="group rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-gold/40 hover:bg-accent/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold/25 bg-background">
            <ListChecks className="h-5 w-5 text-gold" aria-hidden="true" />
          </span>
          <span className="mt-4 block font-serif text-2xl text-foreground">
            {ready ? "Examen listo" : "Examen"}
          </span>
          <span className="mt-1 block font-sans text-sm leading-relaxed text-muted-foreground">
            {ready
              ? "40 preguntas, 3 opciones y una sola respuesta correcta."
              : "Se abre cuando llegues a 40 intercambios de estudio."}
          </span>
          <span className="mt-4 inline-flex items-center gap-1 font-sans text-xs font-bold text-primary">
            {ready ? "Empezar" : "Ver cómo funciona"}{" "}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>

        <Link
          to="/aprender/repaso"
          className="group rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-gold/40 hover:bg-accent/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold/25 bg-background">
            <RotateCcw className="h-5 w-5 text-gold" aria-hidden="true" />
          </span>
          <span className="mt-4 block font-serif text-2xl text-foreground">Repaso</span>
          <span className="mt-1 block font-sans text-sm leading-relaxed text-muted-foreground">
            {due > 0
              ? `Tienes ${due} ${due === 1 ? "pregunta" : "preguntas"} para repasar.`
              : "Aquí aparecerán las preguntas que falles o marques como dudosas."}
          </span>
          <span className="mt-4 inline-flex items-center gap-1 font-sans text-xs font-bold text-primary">
            Ir a repaso <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>

        <Link
          to="/aprender/progreso"
          className="group rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-gold/40 hover:bg-accent/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold/25 bg-background">
            <ChartNoAxesCombined className="h-5 w-5 text-gold" aria-hidden="true" />
          </span>
          <span className="mt-4 block font-serif text-2xl text-foreground">Mi progreso</span>
          <span className="mt-1 block font-sans text-sm leading-relaxed text-muted-foreground">
            {summary.totalExams > 0
              ? `Tu media actual es ${summary.averageScore}%.`
              : "Cuando termines tu primer examen verás tu avance aquí."}
          </span>
          <span className="mt-4 inline-flex items-center gap-1 font-sans text-xs font-bold text-primary">
            Ver mi progreso <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>
      </section>

      {!hasSources ? (
        <section className="mt-6 rounded-2xl border border-gold/30 bg-gold/5 p-5">
          <p className="flex items-center gap-2 font-serif text-xl text-foreground">
            <BookOpen className="h-5 w-5 text-gold" aria-hidden="true" />
            Empieza por la biblioteca
          </p>
          <p className="mt-1 font-sans text-sm leading-relaxed text-muted-foreground">
            Para estudiar con tus materiales, sube primero un PDF, un texto o tus apuntes.
          </p>
          <Link
            to="/sources"
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-xs font-bold text-primary-foreground"
          >
            Subir una fuente <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </section>
      ) : null}

      <section className="mt-6 rounded-2xl border border-line bg-surface p-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold">Cómo funciona</p>
        <ol className="mt-3 grid gap-3 sm:grid-cols-3">
          {[
            [
              "1",
              "Sube tus fuentes",
              "La biblioteca guarda tus materiales y los prepara para buscar en ellos.",
            ],
            [
              "2",
              "Conversa y practica",
              "El estudio te hace preguntas sobre el material. Cada intercambio queda guardado.",
            ],
            [
              "3",
              "Examina y repasa",
              "A los 40 intercambios llega el examen. Después, repasas solo lo que fallas.",
            ],
          ].map(([number, title, detail]) => (
            <li key={number} className="rounded-xl border border-line bg-background p-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold/10 font-mono text-xs font-bold text-gold">
                {number}
              </span>
              <span className="mt-2 block font-serif text-lg text-foreground">{title}</span>
              <span className="mt-1 block font-sans text-xs leading-relaxed text-muted-foreground">
                {detail}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </SiteShell>
  );
}
