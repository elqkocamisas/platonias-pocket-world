import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CheckCircle2, ListChecks, RotateCcw, XCircle } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { LearningTabs } from "@/components/learning/learning-tabs";
import { SiteShell } from "@/components/site-shell";
import { EmptyState } from "@/components/workspace/state-panel";
import { useWorkspaceSync } from "@/components/workspace/workspace-context";
import { questionsForBatch } from "@/lib/learning/exam";
import { buildTutorSummary } from "@/lib/learning/report";
import {
  finishLearningAttempt,
  saveLearningAnswer,
  latestAttemptFor,
  latestSessionFor,
  markQuestionDoubtful,
  startLearningAttempt,
  type FinishAttemptResult,
} from "@/lib/learning/store";
import { useLearningState } from "@/lib/learning/use-learning";
import type { ExamAnswer, ExamAttempt, ExamQuestion } from "@/lib/learning/types";

export const Route = createFileRoute("/aprender/examen")({
  head: () => ({
    meta: [
      { title: "Examen · Aprender · Lagrange Academia" },
      {
        name: "description",
        content: "Un test de 40 preguntas y 3 opciones sobre el material que has estudiado.",
      },
    ],
  }),
  component: ExamenPage,
});

function ExamenPage() {
  const state = useLearningState();
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, ExamAnswer>>({});
  const [result, setResult] = useState<FinishAttemptResult | null>(null);
  const [starting, setStarting] = useState(false);
  const questionStartedAt = useRef(Date.now());

  useWorkspaceSync({
    document: null,
    concept: "Aprender · examen",
    nextReviewAt: null,
  });

  const batch = [...state.batches]
    .reverse()
    .find(
      (item) =>
        item.status === "ready" || item.status === "in_progress" || item.status === "completed",
    );
  const questions = useMemo(
    () => (batch ? questionsForBatch(state.questions, batch.id) : []),
    [batch, state.questions],
  );
  const attempt = batch ? latestAttemptFor(state, batch.id) : undefined;
  const activeSession = latestSessionFor(state);
  const collecting = activeSession
    ? [...state.batches]
        .reverse()
        .find((item) => item.sessionId === activeSession.id && item.status === "collecting")
    : undefined;

  useEffect(() => {
    if (!attempt || attempt.finishedAt || attemptId) return;
    setAttemptId(attempt.id);
    setAnswers(
      Object.fromEntries(attempt.answers.map((answer) => [answer.questionId, answer])) as Record<
        string,
        ExamAnswer
      >,
    );
  }, [attempt, attemptId]);

  const finishedAttempt: ExamAttempt | undefined =
    result?.attempt ?? (attempt?.finishedAt ? attempt : undefined);
  const summary = result?.summary ?? buildTutorSummary(state);

  const start = async () => {
    if (!batch) return;
    setStarting(true);
    try {
      const started = await startLearningAttempt(batch.id);
      setAttemptId(started.id);
      setAnswers({});
      setIndex(0);
      setResult(null);
      questionStartedAt.current = Date.now();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo empezar el examen.");
    } finally {
      setStarting(false);
    }
  };

  const choose = (question: ExamQuestion, chosenIndex: 0 | 1 | 2) => {
    if (!attemptId) return;
    const answer: ExamAnswer = {
      questionId: question.id,
      chosenIndex,
      isCorrect: question.correctIndex === chosenIndex,
      timeMs: Math.max(0, Date.now() - questionStartedAt.current),
    };
    setAnswers((current) => ({ ...current, [question.id]: answer }));
    void saveLearningAnswer(attemptId, answer);
  };

  const goTo = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= questions.length) return;
    setIndex(nextIndex);
    questionStartedAt.current = Date.now();
  };

  const finish = async () => {
    if (!attemptId) return;
    const missing = questions.find((question) => !answers[question.id]);
    if (missing) {
      toast.error("Responde todas las preguntas antes de terminar.");
      setIndex(questions.findIndex((question) => question.id === missing.id));
      return;
    }
    try {
      const finished = await finishLearningAttempt(attemptId, Object.values(answers));
      setResult(finished);
      toast.success("Examen corregido. Tu progreso ya está actualizado.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo corregir el examen.");
    }
  };

  const current = questions[index];
  const answeredCount = Object.keys(answers).length;
  const isFinished = Boolean(finishedAttempt?.finishedAt);

  return (
    <SiteShell>
      <section className="pt-6 sm:pt-8">
        <span className="inline-block rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-sans text-[11px] font-bold uppercase tracking-widest text-gold">
          Aprender · Examen
        </span>
        <h1 className="mt-3 font-serif text-4xl text-foreground sm:text-5xl">Tu examen</h1>
        <p className="mt-2 max-w-xl font-serif text-base leading-relaxed text-muted-foreground">
          40 preguntas, 3 opciones y una sola respuesta correcta. Sin prisa.
        </p>
        <LearningTabs current="examen" />
      </section>

      {!batch ? (
        <div className="mt-6">
          <EmptyState
            icon={ListChecks}
            title="Todavía no hay examen"
            description={
              collecting
                ? `Te faltan ${Math.max(0, 40 - collecting.turnCount)} intercambios de estudio para abrirlo.`
                : "Sigue estudiando con tus fuentes. El examen aparece al llegar a 40 intercambios."
            }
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
      ) : isFinished ? (
        <ResultPanel
          attempt={finishedAttempt!}
          summary={summary}
          questions={questions}
          onDoubtful={(questionId) => void markQuestionDoubtful(questionId)}
        />
      ) : !attemptId ? (
        <section className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold">
                Listo para empezar
              </p>
              <h2 className="mt-1 font-serif text-3xl text-foreground">
                40 preguntas · 3 opciones
              </h2>
              <p className="mt-2 max-w-xl font-sans text-sm leading-relaxed text-muted-foreground">
                Puedes moverte entre preguntas antes de terminar. Al acabar verás tu nota y las
                explicaciones de lo que falles.
              </p>
            </div>
            <span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-sans text-xs font-bold text-gold">
              {batch.materia}
            </span>
          </div>
          <ul className="mt-4 grid gap-2 font-sans text-sm text-muted-foreground sm:grid-cols-3">
            <li className="rounded-xl border border-line bg-background p-3">40 preguntas</li>
            <li className="rounded-xl border border-line bg-background p-3">
              3 opciones por pregunta
            </li>
            <li className="rounded-xl border border-line bg-background p-3">
              Corrección inmediata
            </li>
          </ul>
          <button
            type="button"
            onClick={() => void start()}
            disabled={starting}
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-3 font-sans text-sm font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {starting ? "Preparando…" : "Empezar el examen"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>
      ) : current ? (
        <section className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-sans text-xs font-bold uppercase tracking-widest text-gold">
              Pregunta {index + 1} de {questions.length}
            </p>
            <p className="font-sans text-xs text-muted-foreground">
              {answeredCount}/{questions.length} respondidas
            </p>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-accent" aria-hidden="true">
            <div
              className="h-full rounded-full bg-gold transition-[width]"
              style={{ width: `${((index + 1) / questions.length) * 100}%` }}
            />
          </div>

          <h2 className="mt-6 font-serif text-2xl leading-snug text-foreground sm:text-3xl">
            {current.stem}
          </h2>
          <div className="mt-5 grid gap-2">
            {current.options.map((option, optionIndex) => {
              const chosen = answers[current.id]?.chosenIndex === optionIndex;
              return (
                <button
                  key={`${current.id}-${optionIndex}`}
                  type="button"
                  onClick={() => choose(current, optionIndex as 0 | 1 | 2)}
                  className={`flex min-h-11 items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                    chosen
                      ? "border-gold/60 bg-gold/10 text-foreground"
                      : "border-line bg-background text-foreground hover:border-gold/30 hover:bg-accent/40"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] font-bold ${
                      chosen
                        ? "border-gold bg-gold text-primary-foreground"
                        : "border-line text-muted-foreground"
                    }`}
                    aria-hidden="true"
                  >
                    {String.fromCharCode(65 + optionIndex)}
                  </span>
                  <span className="font-serif text-base leading-relaxed">{option}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              disabled={index === 0}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 py-2.5 font-sans text-xs font-bold text-foreground hover:bg-accent disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Anterior
            </button>
            {index === questions.length - 1 ? (
              <button
                type="button"
                onClick={() => void finish()}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-xs font-bold text-primary-foreground hover:bg-primary/90"
              >
                Terminar y corregir
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goTo(index + 1)}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-xs font-bold text-primary-foreground hover:bg-primary/90"
              >
                Siguiente
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      ) : null}
    </SiteShell>
  );
}

function ResultPanel({
  attempt,
  summary,
  questions,
  onDoubtful,
}: {
  attempt: ExamAttempt;
  summary: ReturnType<typeof buildTutorSummary>;
  questions: ExamQuestion[];
  onDoubtful: (questionId: string) => void;
}) {
  const percent = attempt.total > 0 ? Math.round((attempt.score / attempt.total) * 100) : 0;
  const failed = questions.filter((question) => {
    const answer = attempt.answers.find((item) => item.questionId === question.id);
    return answer && !answer.isCorrect;
  });

  return (
    <>
      <section className="mt-6 rounded-2xl border border-gold/40 bg-gold/5 p-5 sm:p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold">
          Examen corregido
        </p>
        <div className="mt-2 flex flex-wrap items-end gap-3">
          <p className="font-serif text-6xl text-foreground">{percent}%</p>
          <p className="pb-1 font-sans text-sm text-muted-foreground">
            {attempt.score} de {attempt.total} correctas
          </p>
        </div>
        <p className="mt-2 max-w-xl font-serif text-lg leading-relaxed text-foreground">
          {summary.narrative}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to="/aprender/repaso"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-xs font-bold text-primary-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Repasar lo fallado
          </Link>
          <Link
            to="/aprender/progreso"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 py-2.5 font-sans text-xs font-bold text-foreground hover:bg-accent"
          >
            Ver mi progreso
          </Link>
          <Link
            to="/aprender/estudio"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 py-2.5 font-sans text-xs font-bold text-foreground hover:bg-accent"
          >
            Volver a estudiar
          </Link>
        </div>
      </section>

      <section className="mt-5">
        <h2 className="font-serif text-2xl text-foreground">Revisión</h2>
        <p className="mt-1 font-sans text-xs text-muted-foreground">
          Las preguntas falladas ya están en Repaso. Puedes añadir dudas aunque hayas acertado.
        </p>
        <div className="mt-3 space-y-3">
          {questions.map((question) => {
            const answer = attempt.answers.find((item) => item.questionId === question.id);
            const correct = answer?.isCorrect ?? false;
            return (
              <article key={question.id} className="rounded-2xl border border-line bg-surface p-4">
                <div className="flex items-start gap-2">
                  {correct ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-serif text-base leading-snug text-foreground">
                      {question.position}. {question.stem}
                    </p>
                    <p className="mt-2 font-sans text-xs font-semibold text-muted-foreground">
                      Correcta: {question.options[question.correctIndex]}
                    </p>
                    <p className="mt-1 font-serif text-xs leading-relaxed text-muted-foreground">
                      {question.explanation}
                    </p>
                    {!correct ? (
                      <button
                        type="button"
                        onClick={() => onDoubtful(question.id)}
                        className="mt-2 inline-flex min-h-9 items-center rounded-lg border border-line px-2.5 py-1.5 font-sans text-[11px] font-bold text-muted-foreground hover:bg-accent"
                      >
                        Marcar como duda
                      </button>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
