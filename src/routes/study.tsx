import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, BookOpen, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { SessionProgress } from "@/components/academy/session-progress";
import { StudyCard } from "@/components/academy/study-card";
import { EngineBadge } from "@/components/llm/engine-badge";
import { SiteShell } from "@/components/site-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/workspace/state-panel";
import { StudyTabs } from "@/components/workspace/surface-tabs";
import { useWorkspaceSync } from "@/components/workspace/workspace-context";
import {
  buildExplanation,
  buildHints,
  buildReprompt,
  createStudySession,
  evaluateAnswer,
  finishStudySession,
  isDue,
  qualityFromEvaluation,
  recordSessionAttempt,
  scheduleReview,
  shouldExplain,
  updateGapProfile,
  type AnswerEvaluation,
  type Attempt,
  type Explanation,
} from "@/lib/academy";
import { useAcademyStore } from "@/lib/academy-store";
import { createLlmProvider } from "@/lib/llm/create-provider";
import { llmGateway } from "@/lib/llm-gateway.functions";
import { listApprovedStudyQuestions } from "@/lib/platform.functions";
import { usePlatform } from "@/lib/platform/use-platform";
import { tokenize } from "@/lib/rag";
import { useRagCorpus } from "@/lib/rag-store";
import { toStudyQuestion } from "@/lib/semantics/adapter";
import {
  buildSemanticExplanation,
  buildSemanticReprompt,
  evaluateSemanticAnswer,
  semanticToAnswerEvaluation,
} from "@/lib/semantics/evaluate";
import { listQuestions } from "@/lib/semantics/store";
import type { SemanticQuestion } from "@/lib/semantics/types";

export const Route = createFileRoute("/study")({
  head: () => ({
    meta: [
      { title: "Estudio · Sistema Lagrange" },
      {
        name: "description",
        content:
          "Academia multidisciplinar: responde sobre tus fuentes, recibe pistas y convierte tus lagunas en repaso.",
      },
      { property: "og:title", content: "Estudio · Sistema Lagrange" },
      {
        property: "og:description",
        content: "Un bucle pedagógico local sobre tus propios textos.",
      },
      { property: "og:type", content: "website" },
      { property: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Estudio,
});

function newId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function Estudio() {
  const corpus = useRagCorpus();
  const platform = usePlatform();
  const academy = useAcademyStore(corpus.documents, corpus.loading);
  const fetchApproved = useServerFn(listApprovedStudyQuestions);
  const approved = useQuery({
    queryKey: ["platform-approved-questions", platform.tenant?.id ?? "none"],
    queryFn: () =>
      fetchApproved({
        data: platform.tenant ? { tenantId: platform.tenant.id } : {},
      }),
    enabled: platform.ready && Boolean(platform.tenant),
    retry: false,
    staleTime: 30_000,
  });
  const [session, setSession] = useState(() =>
    createStudySession(newId("session"), [], new Date()),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [evaluation, setEvaluation] = useState<AnswerEvaluation | null>(null);
  const [revealedHints, setRevealedHints] = useState(0);
  const [showExplanation, setShowExplanation] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [semanticQuestions, setSemanticQuestions] = useState<SemanticQuestion[]>([]);
  const [semanticExplanation, setSemanticExplanation] = useState<Explanation | null>(null);
  const [explaining, setExplaining] = useState(false);
  const [docFilter, setDocFilter] = useState("all");
  const [conceptFilter, setConceptFilter] = useState("all");
  const callGateway = useServerFn(llmGateway);
  const provider = useMemo(
    () => createLlmProvider((request) => callGateway({ data: request })),
    [callGateway],
  );
  const sessionRef = useRef(session);
  const saveSession = academy.saveSession;

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(
    () => () => {
      const activeSession = sessionRef.current;
      if (activeSession.attempts > 0) {
        void saveSession(finishStudySession(activeSession));
      }
    },
    [saveSession],
  );

  const activeDocIds = useMemo(
    () =>
      new Set(
        corpus.documents.filter((document) => document.active).map((document) => document.id),
      ),
    [corpus.documents],
  );

  useEffect(() => {
    let active = true;
    const ids = [...activeDocIds];
    if (ids.length === 0) {
      setSemanticQuestions([]);
      return;
    }
    void Promise.all(ids.map((id) => listQuestions(id)))
      .then((groups) => {
        if (active) setSemanticQuestions(groups.flat());
      })
      .catch(() => {
        if (active) setSemanticQuestions([]);
      });
    return () => {
      active = false;
    };
  }, [activeDocIds]);

  const semanticStudyQuestions = useMemo(
    () =>
      semanticQuestions.filter((question) => activeDocIds.has(question.docId)).map(toStudyQuestion),
    [semanticQuestions, activeDocIds],
  );

  const platformStudyQuestions = useMemo(
    () =>
      (approved.data ?? []).map((question) => ({
        id: `platform:${question.id}`,
        conceptId: `platform-concept:${question.conceptLabel}`,
        conceptLabel: question.conceptLabel,
        docId: question.sourceId,
        docName: question.sourceName,
        prompt: question.prompt,
        citation: {
          docId: question.sourceId,
          docName: question.sourceName,
          quote: question.citation,
          score: 1,
        },
        referenceTerms: [
          ...new Set([...tokenize(question.answer), ...tokenize(question.citation)]),
        ].slice(0, 10),
        sourceChunkId: "",
        createdAt: "",
        audited: true,
      })),
    [approved.data],
  );

  const questions = useMemo(
    () => [
      ...platformStudyQuestions,
      ...semanticStudyQuestions,
      ...academy.questions.filter((question) => activeDocIds.has(question.docId)),
    ],
    [academy.questions, activeDocIds, platformStudyQuestions, semanticStudyQuestions],
  );

  const documentOptions = useMemo(() => {
    const names = new Map<string, string>();
    for (const question of questions) names.set(question.docId, question.docName);
    return [...names.entries()].sort((left, right) => left[1].localeCompare(right[1], "es"));
  }, [questions]);

  const conceptOptions = useMemo(() => {
    const labels = new Set(
      questions
        .filter((question) => docFilter === "all" || question.docId === docFilter)
        .map((question) => question.conceptLabel),
    );
    return [...labels].sort((left, right) => left.localeCompare(right, "es"));
  }, [docFilter, questions]);

  useEffect(() => {
    if (conceptFilter !== "all" && !conceptOptions.includes(conceptFilter)) {
      setConceptFilter("all");
    }
  }, [conceptFilter, conceptOptions]);

  const filtered = useMemo(
    () =>
      questions.filter(
        (question) =>
          (docFilter === "all" || question.docId === docFilter) &&
          (conceptFilter === "all" || question.conceptLabel === conceptFilter),
      ),
    [conceptFilter, docFilter, questions],
  );

  const ordered = useMemo(() => {
    const reviewByQuestion = new Map(academy.reviews.map((review) => [review.questionId, review]));
    const attemptsByQuestion = new Map<string, number>();
    for (const attempt of academy.attempts) {
      attemptsByQuestion.set(
        attempt.questionId,
        (attemptsByQuestion.get(attempt.questionId) ?? 0) + 1,
      );
    }

    return [...filtered].sort((left, right) => {
      const leftReview = reviewByQuestion.get(left.id);
      const rightReview = reviewByQuestion.get(right.id);
      const leftDue = leftReview && isDue(leftReview) ? 0 : 1;
      const rightDue = rightReview && isDue(rightReview) ? 0 : 1;
      if (leftDue !== rightDue) return leftDue - rightDue;
      if (leftReview && rightReview) return leftReview.dueAt.localeCompare(rightReview.dueAt);
      const leftSemantic = "engine" in left && left.engine === "semantic" ? 0 : 1;
      const rightSemantic = "engine" in right && right.engine === "semantic" ? 0 : 1;
      if (leftSemantic !== rightSemantic) return leftSemantic - rightSemantic;
      return (attemptsByQuestion.get(left.id) ?? 0) - (attemptsByQuestion.get(right.id) ?? 0);
    });
  }, [filtered, academy.reviews, academy.attempts]);

  const current = ordered.find((question) => question.id === selectedId) ?? ordered[0] ?? null;
  const currentIndex = current ? ordered.findIndex((question) => question.id === current.id) : -1;
  const currentSemantic = current
    ? (semanticQuestions.find((question) => question.id === current.id) ?? null)
    : null;
  const nextReviewAt =
    [...academy.reviews].sort((left, right) => left.dueAt.localeCompare(right.dueAt))[0]?.dueAt ??
    null;

  useWorkspaceSync({
    document: current
      ? { id: current.docId, name: current.docName }
      : (() => {
          const document = corpus.documents.find((item) => item.active) ?? corpus.documents[0];
          return document ? { id: document.id, name: document.name } : null;
        })(),
    concept: current?.conceptLabel ?? null,
    nextReviewAt,
  });

  useEffect(() => {
    if (ordered.length === 0) {
      if (selectedId !== null) setSelectedId(null);
      return;
    }
    if (!selectedId || !ordered.some((question) => question.id === selectedId)) {
      setSelectedId(ordered[0]?.id ?? null);
    }
  }, [ordered, selectedId]);

  useEffect(() => {
    setAnswer("");
    setEvaluation(null);
    setRevealedHints(0);
    setShowExplanation(false);
    setSaveError(null);
    setSemanticExplanation(null);
  }, [current?.id]);

  const hints = useMemo(() => {
    if (!current) return [];
    try {
      return buildHints(current);
    } catch {
      return [];
    }
  }, [current]);

  const failures = useMemo(
    () =>
      current
        ? academy.attempts.filter(
            (attempt) =>
              attempt.questionId === current.id && attempt.evaluation.verdict !== "correct",
          ).length
        : 0,
    [academy.attempts, current],
  );

  const canExplain = Boolean(
    evaluation && evaluation.verdict !== "correct" && shouldExplain(failures),
  );
  const reprompt =
    current && evaluation
      ? currentSemantic
        ? buildSemanticReprompt(current, evaluation, currentSemantic.answer)
        : buildReprompt(current, evaluation)
      : null;
  const explanation = currentSemantic
    ? semanticExplanation
    : current && showExplanation
      ? buildExplanation(current)
      : null;

  const explain = async () => {
    if (!current || !currentSemantic || explaining) {
      setShowExplanation(true);
      return;
    }
    setExplaining(true);
    try {
      setSemanticExplanation(await buildSemanticExplanation(currentSemantic, provider));
    } finally {
      setExplaining(false);
    }
  };

  const submit = async () => {
    if (!current || !answer.trim() || saving) return;

    const now = new Date();
    setSaving(true);
    setSaveError(null);

    try {
      const local = evaluateAnswer(answer, current);
      const result = currentSemantic
        ? semanticToAnswerEvaluation(
            await evaluateSemanticAnswer(currentSemantic, answer, provider, undefined, () => local),
          )
        : local;
      setEvaluation(result);
      const existingReview = academy.reviews.find((review) => review.questionId === current.id);
      const review = scheduleReview(current.id, existingReview, qualityFromEvaluation(result), now);
      const existingGap = academy.gaps.find((gap) => gap.conceptId === current.conceptId);
      const gap = updateGapProfile(existingGap, current, result, now);
      const updatedSession = recordSessionAttempt(session, current.id, result);
      const attempt: Attempt = {
        id: newId("attempt"),
        questionId: current.id,
        conceptId: current.conceptId,
        sessionId: session.id,
        answer: answer.trim(),
        evaluation: result,
        createdAt: now.toISOString(),
      };

      await academy.recordAttempt({ attempt, review, gap, session: updatedSession });
      setSession(updatedSession);
      setAnswer("");
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "No se pudo guardar el intento.");
    } finally {
      setSaving(false);
    }
  };

  const nextQuestion = () => {
    if (!current || ordered.length === 0) return;
    const next = ordered[(currentIndex + 1) % ordered.length];
    if (next) setSelectedId(next.id);
  };

  const busy = corpus.loading || academy.loading;

  return (
    <SiteShell>
      <section className="pt-6 sm:pt-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-widest text-gold">Estudiar</p>
            <h1 className="mt-2 font-serif text-4xl text-foreground sm:text-5xl">
              Una pregunta cada vez
            </h1>
            <p className="mt-2 max-w-xl font-serif text-base leading-relaxed text-muted-foreground">
              Lee el pasaje, responde con tus palabras y comprueba qué has entendido. Si fallas,
              volverá en el repaso.
            </p>
          </div>
          <EngineBadge documentId={current?.docId ?? null} />
        </div>
        <StudyTabs current="preguntas" />
      </section>

      {questions.length > 0 ? (
        <section className="mt-5 rounded-2xl border border-line bg-surface p-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-gold" aria-hidden="true" />
            <h2 className="font-serif text-xl text-foreground">Elige qué practicar</h2>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block font-sans text-xs font-bold text-muted-foreground">
              Fuente
              <select
                value={docFilter}
                onChange={(event) => {
                  setDocFilter(event.target.value);
                  setConceptFilter("all");
                }}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 font-serif text-base text-foreground"
              >
                <option value="all">Todas las fuentes</option>
                {documentOptions.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block font-sans text-xs font-bold text-muted-foreground">
              Tema
              <select
                value={conceptFilter}
                onChange={(event) => setConceptFilter(event.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 font-serif text-base text-foreground"
              >
                <option value="all">Todos los temas</option>
                {conceptOptions.map((label) => (
                  <option key={label} value={label}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {docFilter !== "all" || conceptFilter !== "all" ? (
            <button
              type="button"
              onClick={() => {
                setDocFilter("all");
                setConceptFilter("all");
              }}
              className="mt-3 min-h-11 rounded-xl border border-line px-4 py-2 font-sans text-xs font-bold text-muted-foreground transition-colors hover:text-foreground"
            >
              Limpiar filtros
            </button>
          ) : null}
        </section>
      ) : null}

      {busy ? (
        <LoadingState className="mt-6" label="Preparando tus preguntas…" rows={3} />
      ) : academy.error ? (
        <ErrorState
          className="mt-6"
          title="No se pudo abrir tu progreso"
          description={academy.error}
          onRetry={() => void academy.refresh()}
        />
      ) : corpus.stats.activeDocuments === 0 ? (
        <EmptyState
          className="mt-6"
          icon={BookOpen}
          title="Todavía no hay fuentes"
          description="Sube un texto para preparar conceptos y preguntas."
          action={
            <Link
              to="/sources"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-3 font-sans text-sm font-bold text-primary-foreground hover:bg-primary/90"
            >
              Ir a la biblioteca
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />
      ) : ordered.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={BookOpen}
          title="No hay preguntas con este filtro"
          description={
            docFilter !== "all" || conceptFilter !== "all"
              ? "Prueba a quitar los filtros o elige otra fuente."
              : "No se han encontrado pasajes suficientes. Prueba con otra fuente."
          }
          action={
            docFilter !== "all" || conceptFilter !== "all" ? (
              <button
                type="button"
                onClick={() => {
                  setDocFilter("all");
                  setConceptFilter("all");
                }}
                className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-3 font-sans text-sm font-bold text-primary-foreground hover:bg-primary/90"
              >
                Ver todas las preguntas
              </button>
            ) : (
              <Link
                to="/sources"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gold/30 px-5 py-3 font-sans text-sm font-bold text-gold hover:bg-gold/10"
              >
                Revisar fuentes
              </Link>
            )
          }
        />
      ) : current ? (
        <div className="mt-6 space-y-4">
          <SessionProgress
            attempts={session.attempts}
            total={ordered.length}
            correct={session.correct}
            partial={session.partial}
            incorrect={session.incorrect}
          />

          <section className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-sans text-xs font-bold text-muted-foreground">Pregunta actual</p>
              <p className="font-sans text-xs font-bold text-gold">
                {currentIndex + 1} de {ordered.length}
              </p>
            </div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(((currentIndex + 1) / ordered.length) * 100)}
              aria-label="Pregunta actual del bloque"
              className="mt-2 h-2 overflow-hidden rounded-full bg-accent"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width]"
                style={{ width: `${((currentIndex + 1) / ordered.length) * 100}%` }}
              />
            </div>
          </section>

          {saveError ? (
            <p
              role="alert"
              className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 font-serif text-base text-destructive-foreground"
            >
              {saveError}
            </p>
          ) : null}

          <StudyCard
            question={current}
            answer={answer}
            onAnswerChange={setAnswer}
            onSubmit={() => void submit()}
            disabled={saving}
            evaluation={evaluation}
            hints={hints}
            revealedHints={revealedHints}
            onRevealHint={() => setRevealedHints((value) => Math.min(hints.length, value + 1))}
            reprompt={reprompt}
            explanation={explanation}
            canExplain={canExplain}
            onExplain={() => void explain()}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-sans text-xs font-semibold text-muted-foreground">
              Pregunta {currentIndex + 1} de {ordered.length}
            </p>
            <button
              type="button"
              onClick={nextQuestion}
              aria-label={
                currentIndex + 1 >= ordered.length
                  ? "Volver a la primera pregunta"
                  : "Siguiente pregunta"
              }
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 py-2.5 font-sans text-xs font-bold text-foreground transition-colors hover:border-gold/40 hover:text-gold"
            >
              {currentIndex + 1 >= ordered.length ? "Volver al inicio" : "Siguiente pregunta"}
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </SiteShell>
  );
}
