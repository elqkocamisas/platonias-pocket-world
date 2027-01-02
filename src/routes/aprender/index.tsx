import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BookOpen,
  ChartNoAxesCombined,
  Database,
  ListChecks,
  MessageCircle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useEffect } from "react";

import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
import { SupportServices } from "@/components/navigation/support-services";
import { SiteShell } from "@/components/site-shell";
import { LearningProgress } from "@/components/learning/learning-progress";
import { useWorkspaceSync } from "@/components/workspace/workspace-context";
import { formatNumber } from "@/lib/format";
import { buildTutorSummary } from "@/lib/learning/report";
import {
  collectingBatchFor,
  dueReviewItems,
  latestSessionFor,
  readyBatch,
  touchLearningProfile,
} from "@/lib/learning/store";
import { useLearningState } from "@/lib/learning/use-learning";
import { useRagCorpus } from "@/lib/rag-store";

export const Route = createFileRoute("/aprender/")({
  head: () => ({
    meta: [
      { title: "Aprender · Lagrange" },
      { name: "description", content: "Estudio, examen, repaso y progreso." },
    ],
  }),
  component: AprenderPage,
});

function AprenderPage() {
  const corpus = useRagCorpus();
  const state = useLearningState();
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
  const hasDocuments = corpus.documents.length > 0;
  const hasSources = corpus.stats.activeDocuments > 0;

  const cards = [
    {
      label: "Estudio",
      to: "/aprender/estudio" as const,
      value: `${turns}/40`,
      Icon: MessageCircle,
    },
    {
      label: "Examen",
      to: "/aprender/examen" as const,
      value: ready ? "Listo" : `${turns}/40`,
      Icon: ListChecks,
    },
    {
      label: "Repaso",
      to: "/aprender/repaso" as const,
      value: due > 0 ? String(due) : "0",
      Icon: RotateCcw,
    },
    {
      label: "Progreso",
      to: "/aprender/progreso" as const,
      value: summary.totalExams > 0 ? `${summary.averageScore}%` : "—",
      Icon: ChartNoAxesCombined,
    },
  ];

  return (
    <SiteShell>
      <section className="pt-6 sm:pt-8">
        <Breadcrumbs items={[{ label: "Inicio", to: "/" }, { label: "Aprender" }]} />
        <h1 className="font-serif text-4xl text-foreground sm:text-5xl">Aprender</h1>
      </section>

      <section className="mt-5">
        <LearningProgress
          turns={turns}
          ready={Boolean(ready)}
          documentName={session?.documentName ?? activeDocument?.name ?? null}
        />
      </section>

      {hasDocuments ? (
        hasSources ? (
          <section className="mt-4 rounded-2xl border border-gold/30 bg-gold/5 p-4">
            <p className="flex items-center gap-2 font-serif text-xl text-foreground">
              <Database className="h-5 w-5 text-gold" aria-hidden="true" />
              Mayéutica sobre tus fuentes
            </p>
            <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">
              {formatNumber(corpus.stats.activeDocuments)}{" "}
              {corpus.stats.activeDocuments === 1 ? "fuente activa" : "fuentes activas"} ·{" "}
              {formatNumber(corpus.stats.chunks)} pasajes. Cada pregunta del Estudio recupera citas
              de tu material subido.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                to="/aprender/estudio"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Preguntar sobre mis fuentes
              </Link>
              <Link
                to="/sources"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gold/30 bg-surface px-4 py-2.5 font-sans text-xs font-bold text-gold transition-colors hover:bg-gold/10"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Añadir fuente
              </Link>
            </div>
          </section>
        ) : (
          <section className="mt-4 rounded-2xl border border-gold/30 bg-gold/5 p-4">
            <p className="flex items-center gap-2 font-serif text-xl text-foreground">
              <Database className="h-5 w-5 text-gold" aria-hidden="true" />
              Activa una fuente
            </p>
            <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">
              Tienes {formatNumber(corpus.documents.length)} fuentes en la biblioteca, pero ninguna
              activa. Actívalas para que la mayéutica vuelva a citar tu material.
            </p>
            <Link
              to="/sources"
              className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-gold/30 bg-surface px-4 py-2.5 font-sans text-xs font-bold text-gold"
            >
              Activar fuentes
            </Link>
          </section>
        )
      ) : (
        <section className="mt-4 rounded-2xl border border-gold/30 bg-gold/5 p-4">
          <p className="flex items-center gap-2 font-serif text-xl text-foreground">
            <BookOpen className="h-5 w-5 text-gold" aria-hidden="true" />
            Sube una fuente
          </p>
          <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">
            La mayéutica necesita material. Sube un texto y el Estudio preguntará sobre él con citas
            del pasaje.
          </p>
          <Link
            to="/sources"
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-gold/30 bg-surface px-4 py-2.5 font-sans text-xs font-bold text-gold"
          >
            Abrir biblioteca
          </Link>
        </section>
      )}

      <section className="mt-4 grid grid-cols-2 gap-3">
        {cards.map(({ label, to, value, Icon }) => (
          <Link
            key={to}
            to={to}
            className="flex min-h-28 flex-col justify-between rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-gold/40 hover:bg-accent/40"
          >
            <div className="flex items-start justify-between gap-2">
              <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
              <ArrowUpRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </div>
            <div>
              <p className="font-serif text-xl text-foreground">{label}</p>
              <p className="mt-0.5 font-sans text-sm font-semibold text-muted-foreground">
                {value}
              </p>
            </div>
          </Link>
        ))}
      </section>

      <SupportServices className="mt-8" />
    </SiteShell>
  );
}
