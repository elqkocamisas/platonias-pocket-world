import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, BookOpen, Loader2, Sparkles, Target } from "lucide-react";
import { useMemo } from "react";

import { GapList } from "@/components/academy/gap-list";
import { ReviewQueue } from "@/components/academy/review-queue";
import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
import { SiteShell } from "@/components/site-shell";
import { StudyTabs } from "@/components/workspace/surface-tabs";
import { useWorkspaceSync } from "@/components/workspace/workspace-context";
import { isDue } from "@/lib/academy";
import { useAcademyStore } from "@/lib/academy-store";
import { formatDate, formatNumber } from "@/lib/format";
import { useRagCorpus } from "@/lib/rag-store";
import { mergeStudyQuestions, toStudyQuestion } from "@/lib/semantics/adapter";
import { useSemanticData } from "@/lib/semantics/store";

export const Route = createFileRoute("/progress")({
  head: () => ({
    meta: [
      { title: "Progreso · Sistema Lagrange" },
      {
        name: "description",
        content:
          "Repaso espaciado, lagunas priorizadas y sesiones de la academia multidisciplinar local.",
      },
      { property: "og:title", content: "Progreso · Sistema Lagrange" },
      {
        property: "og:description",
        content: "Tus lagunas y tu repaso de hoy, calculados en este dispositivo.",
      },
      { property: "og:type", content: "website" },
      { property: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Progreso,
});

function Progreso() {
  const corpus = useRagCorpus();
  const academy = useAcademyStore(corpus.documents, corpus.loading);
  const semantic = useSemanticData(null);

  const activeDocIds = useMemo(
    () =>
      new Set(
        corpus.documents.filter((document) => document.active).map((document) => document.id),
      ),
    [corpus.documents],
  );

  const semanticQuestions = useMemo(
    () =>
      semantic.data.questions
        .filter((question) => activeDocIds.has(question.docId))
        .map(toStudyQuestion),
    [semantic.data.questions, activeDocIds],
  );

  const activeQuestions = useMemo(
    () =>
      mergeStudyQuestions(
        academy.questions.filter((question) => activeDocIds.has(question.docId)),
        semanticQuestions,
      ),
    [academy.questions, activeDocIds, semanticQuestions],
  );

  const activeReviews = useMemo(
    () =>
      academy.reviews.filter((review) =>
        activeQuestions.some((question) => question.id === review.questionId),
      ),
    [academy.reviews, activeQuestions],
  );

  const activeGaps = useMemo(
    () => academy.gaps.filter((gap) => activeDocIds.has(gap.docId) && gap.failures > 0),
    [academy.gaps, activeDocIds],
  );

  const dueCount = activeReviews.filter((review) => isDue(review)).length;
  const correctAttempts = academy.attempts.filter(
    (attempt) => attempt.evaluation.verdict === "correct",
  ).length;
  const activeDocument =
    corpus.documents.find((document) => document.active) ?? corpus.documents[0] ?? null;
  const nextReviewAt =
    [...activeReviews].sort((left, right) => left.dueAt.localeCompare(right.dueAt))[0]?.dueAt ??
    null;

  useWorkspaceSync({
    document: activeDocument ? { id: activeDocument.id, name: activeDocument.name } : null,
    concept: "Repaso",
    nextReviewAt,
  });
  const recentSessions = [...academy.sessions]
    .sort((left, right) => right.startedAt.localeCompare(left.startedAt))
    .slice(0, 5);

  const busy = corpus.loading || academy.loading || semantic.loading;

  return (
    <SiteShell>
      <section className="pt-6 sm:pt-8">
        <Breadcrumbs
          items={[
            { label: "Inicio", to: "/" },
            { label: "Aprender", to: "/aprender" },
            { label: "Progreso" },
          ]}
        />
        <span className="inline-block rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-gold">
          Biblioteca
        </span>
        <h1 className="mt-4 font-serif text-4xl text-foreground sm:text-5xl">Progreso</h1>
        <p className="mx-auto mt-3 max-w-xl font-serif text-base leading-relaxed text-muted-foreground">
          Repaso pendiente y lagunas por revisar.
        </p>
        <div className="flex justify-center">
          <StudyTabs current="repaso" />
        </div>
      </section>

      {busy ? (
        <section className="mt-8 flex items-center justify-center gap-2 rounded-xl border border-line bg-surface p-8">
          <Loader2 className="h-5 w-5 animate-spin text-gold" aria-hidden="true" />
          <p className="font-serif text-base text-muted-foreground">Leyendo tu progreso local…</p>
        </section>
      ) : academy.error ? (
        <section className="mt-8 rounded-xl border border-destructive/40 bg-destructive/10 p-5">
          <h2 className="font-serif text-xl text-foreground">No se pudo abrir el progreso</h2>
          <p className="mt-2 font-serif text-base text-muted-foreground">{academy.error}</p>
          <button
            type="button"
            onClick={() => void academy.refresh()}
            className="mt-4 rounded-md border border-gold/30 px-4 py-2 font-mono text-xs text-gold hover:bg-gold/10"
          >
            Reintentar
          </button>
        </section>
      ) : corpus.stats.activeDocuments === 0 ? (
        <section className="mt-8 rounded-xl border border-line bg-surface p-6 text-center">
          <BookOpen className="mx-auto h-6 w-6 text-gold" aria-hidden="true" />
          <h2 className="mt-3 font-serif text-2xl text-foreground">Sin fuentes</h2>
          <p className="mx-auto mt-2 max-w-md font-serif text-sm leading-relaxed text-muted-foreground">
            Sube un texto para empezar.
          </p>
          <Link
            to="/sources"
            className="mt-5 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground hover:bg-primary/90"
          >
            Ir a Fuentes
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      ) : (
        <div className="mt-8 space-y-8">
          <section
            className="grid grid-cols-2 gap-3 sm:grid-cols-4"
            aria-label="Resumen del progreso"
          >
            {[
              { label: "Repasos hoy", value: dueCount, Icon: Target },
              { label: "Aciertos", value: correctAttempts, Icon: BarChart3 },
              { label: "Lagunas", value: activeGaps.length, Icon: BookOpen },
              { label: "Preguntas IA", value: semanticQuestions.length, Icon: Sparkles },
            ].map(({ label, value, Icon }) => (
              <div key={label} className="rounded-xl border border-line bg-surface p-3 text-center">
                <Icon className="mx-auto h-4 w-4 text-gold" aria-hidden="true" />
                <p className="mt-1 font-serif text-2xl text-gold">{formatNumber(value)}</p>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  {label}
                </p>
              </div>
            ))}
          </section>

          <section aria-labelledby="repaso-hoy">
            <h2 id="repaso-hoy" className="font-serif text-2xl text-foreground">
              Repaso de hoy
            </h2>
            <div className="mt-3">
              <ReviewQueue reviews={activeReviews} questions={activeQuestions} />
            </div>
            <Link
              to="/study"
              className="mt-3 inline-flex items-center gap-2 font-mono text-xs text-gold underline-offset-4 hover:underline"
            >
              Empezar una sesión
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </section>

          <section aria-labelledby="lagunas">
            <h2 id="lagunas" className="font-serif text-2xl text-foreground">
              Lagunas priorizadas
            </h2>
            <p className="mt-1 font-serif text-base text-muted-foreground">
              Las ideas que más veces se te resisten aparecen primero.
            </p>
            <div className="mt-3">
              <GapList gaps={activeGaps} />
            </div>
          </section>

          <section aria-labelledby="sesiones">
            <h2 id="sesiones" className="font-serif text-2xl text-foreground">
              Últimas sesiones
            </h2>
            {recentSessions.length === 0 ? (
              <p className="mt-3 rounded-xl border border-line bg-surface p-4 font-serif text-base text-muted-foreground">
                Aún no has cerrado ninguna sesión. En cuanto respondas una pregunta, aparecerá aquí.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {recentSessions.map((session) => (
                  <li
                    key={session.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface p-4"
                  >
                    <div>
                      <p className="font-serif text-base text-foreground">
                        {formatDate(session.startedAt)}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                        {session.attempts} intentos · {session.correct} correctos ·{" "}
                        {session.partial} parciales · {session.incorrect} incorrectos
                      </p>
                    </div>
                    <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-1 font-mono text-[10px] text-gold">
                      {session.endedAt ? "Cerrada" : "En curso"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </SiteShell>
  );
}
