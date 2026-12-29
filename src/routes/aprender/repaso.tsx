import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, ListChecks, RotateCcw, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { LearningTabs } from "@/components/learning/learning-tabs";
import { SiteShell } from "@/components/site-shell";
import { EmptyState } from "@/components/workspace/state-panel";
import { useWorkspaceSync } from "@/components/workspace/workspace-context";
import {
  answerReviewItem,
  dueReviewItems,
  questionForReview,
  type ReviewAnswerResult,
} from "@/lib/learning/store";
import { useLearningState } from "@/lib/learning/use-learning";

export const Route = createFileRoute("/aprender/repaso")({
  head: () => ({
    meta: [
      { title: "Repaso · Aprender · Lagrange Academia" },
      {
        name: "description",
        content: "Repite solo las preguntas que fallaste o marcaste como dudosas.",
      },
    ],
  }),
  component: RepasoPage,
});

function RepasoPage() {
  const state = useLearningState();
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<ReviewAnswerResult | null>(null);
  const [checking, setChecking] = useState(false);

  useWorkspaceSync({
    document: null,
    concept: "Aprender · repaso",
    nextReviewAt: null,
  });

  const due = dueReviewItems(state);
  const queue = useMemo(
    () =>
      [...state.reviews].sort((left, right) => {
        const leftDue = new Date(left.nextReviewAt).getTime() <= Date.now() ? 0 : 1;
        const rightDue = new Date(right.nextReviewAt).getTime() <= Date.now() ? 0 : 1;
        return leftDue - rightDue || left.nextReviewAt.localeCompare(right.nextReviewAt);
      }),
    [state.reviews],
  );
  const current = queue[index];
  const question = current ? questionForReview(state, current) : undefined;
  const finishedAttempts = [...state.attempts]
    .filter((attempt) => attempt.finishedAt)
    .reverse()
    .slice(0, 5);

  const check = async (chosenIndex: 0 | 1 | 2) => {
    if (!current || checking || feedback) return;
    setChecking(true);
    try {
      const result = await answerReviewItem(current.id, chosenIndex);
      setFeedback(result);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo comprobar la respuesta.");
    } finally {
      setChecking(false);
    }
  };

  const next = () => {
    setFeedback(null);
    setIndex((currentIndex) => Math.min(queue.length, currentIndex + 1));
  };

  return (
    <SiteShell>
      <section className="pt-6 sm:pt-8">
        <span className="inline-block rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-sans text-[11px] font-bold uppercase tracking-widest text-gold">
          Aprender · Repaso
        </span>
        <h1 className="mt-3 font-serif text-4xl text-foreground sm:text-5xl">Repasa lo justo</h1>
        <p className="mt-2 max-w-xl font-serif text-base leading-relaxed text-muted-foreground">
          Primero lo que fallaste o dudaste. Después, vuelve cuando toque.
        </p>
        <LearningTabs current="repaso" />
      </section>

      <section className="mt-5 flex flex-wrap gap-2">
        <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 font-sans text-xs font-semibold text-muted-foreground">
          <RotateCcw className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
          {due.length} para hoy
        </span>
        <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 font-sans text-xs font-semibold text-muted-foreground">
          <ListChecks className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
          {queue.length} en total
        </span>
      </section>

      {queue.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={RotateCcw}
            title="Todavía no hay nada que repasar"
            description="Cuando falles una pregunta del examen o marques una duda, aparecerá aquí."
            action={
              <Link
                to="/aprender/estudio"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-3 font-sans text-sm font-bold text-primary-foreground"
              >
                Seguir estudiando <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
        </div>
      ) : !current || !question ? (
        <section className="mt-6 rounded-2xl border border-gold/40 bg-gold/5 p-5">
          <p className="font-serif text-2xl text-foreground">Repaso completado</p>
          <p className="mt-1 font-sans text-sm text-muted-foreground">
            Has revisado las preguntas de esta vuelta. Vuelve mañana o sigue estudiando.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to="/aprender/estudio"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-xs font-bold text-primary-foreground"
            >
              Seguir estudiando
            </Link>
            <Link
              to="/aprender/progreso"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 py-2.5 font-sans text-xs font-bold text-foreground hover:bg-accent"
            >
              Ver mi progreso
            </Link>
          </div>
        </section>
      ) : (
        <section className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-sans text-xs font-bold uppercase tracking-widest text-gold">
              Repaso {index + 1} de {queue.length}
            </p>
            <span className="rounded-full border border-line px-2.5 py-1 font-sans text-[11px] font-semibold text-muted-foreground">
              {current.reason === "doubtful"
                ? "Duda"
                : current.reason === "manual"
                  ? "Manual"
                  : "Fallada"}
            </span>
          </div>

          <h2 className="mt-5 font-serif text-2xl leading-snug text-foreground sm:text-3xl">
            {question.stem}
          </h2>
          <div className="mt-5 grid gap-2">
            {question.options.map((option, optionIndex) => {
              const isCorrectOption =
                feedback?.question.id === question.id && optionIndex === question.correctIndex;
              const isWrongChoice =
                feedback?.question.id === question.id &&
                !feedback.correct &&
                optionIndex === feedback.chosenIndex;
              return (
                <button
                  key={`${question.id}-${optionIndex}`}
                  type="button"
                  onClick={() => void check(optionIndex as 0 | 1 | 2)}
                  disabled={Boolean(feedback) || checking}
                  className={`flex min-h-11 items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                    isCorrectOption
                      ? "border-emerald-500/50 bg-emerald-500/10"
                      : isWrongChoice
                        ? "border-destructive/40 bg-destructive/5"
                        : "border-line bg-background text-foreground hover:border-gold/30 hover:bg-accent/40"
                  }`}
                >
                  <span
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line font-mono text-[11px] font-bold text-muted-foreground"
                    aria-hidden="true"
                  >
                    {String.fromCharCode(65 + optionIndex)}
                  </span>
                  <span className="font-serif text-base leading-relaxed">{option}</span>
                </button>
              );
            })}
          </div>

          {feedback ? (
            <div
              className={`mt-4 rounded-xl border p-4 ${
                feedback.correct
                  ? "border-emerald-500/40 bg-emerald-500/5"
                  : "border-destructive/40 bg-destructive/5"
              }`}
            >
              <p className="flex items-center gap-2 font-sans text-sm font-bold text-foreground">
                {feedback.correct ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                ) : (
                  <XCircle className="h-4 w-4 text-destructive" aria-hidden="true" />
                )}
                {feedback.correct ? "Correcto" : "Todavía no"}
              </p>
              <p className="mt-1 font-serif text-sm leading-relaxed text-muted-foreground">
                {feedback.question.explanation}
              </p>
              <button
                type="button"
                onClick={next}
                className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-xs font-bold text-primary-foreground"
              >
                Siguiente <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </section>
      )}

      <section className="mt-6">
        <h2 className="font-serif text-2xl text-foreground">Tus últimos exámenes</h2>
        {finishedAttempts.length === 0 ? (
          <p className="mt-2 font-sans text-sm text-muted-foreground">
            Aún no has terminado ningún examen.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {finishedAttempts.map((attempt) => {
              const percent =
                attempt.total > 0 ? Math.round((attempt.score / attempt.total) * 100) : 0;
              return (
                <li
                  key={attempt.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-3"
                >
                  <span className="font-sans text-sm font-semibold text-foreground">
                    {new Date(attempt.finishedAt ?? attempt.startedAt).toLocaleDateString("es")}
                  </span>
                  <span className="font-sans text-xs text-muted-foreground">
                    {attempt.score} de {attempt.total} · {percent}%
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </SiteShell>
  );
}
