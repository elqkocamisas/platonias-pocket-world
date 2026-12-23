import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, BookOpen, Loader2, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { SessionProgress } from "@/components/academy/session-progress";
import { StudyCard } from "@/components/academy/study-card";
import { EngineBadge } from "@/components/llm/engine-badge";
import { SiteShell } from "@/components/site-shell";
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

  const ordered = useMemo(() => {
    const reviewByQuestion = new Map(academy.reviews.map((review) => [review.questionId, review]));
    const attemptsByQuestion = new Map<string, number>();
    for (const attempt of academy.attempts) {
      attemptsByQuestion.set(
        attempt.questionId,
        (attemptsByQuestion.get(attempt.questionId) ?? 0) + 1,
      );
    }

    return [...questions].sort((left, right) => {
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
  }, [questions, academy.reviews, academy.attempts]);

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
      <section className="pt-10 text-center">
        <span className="inline-block rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-gold">
          Estudio
        </span>
        <h1 className="mt-4 font-serif text-4xl text-foreground sm:text-5xl">Estudio</h1>
        <p className="mx-auto mt-3 max-w-xl font-serif text-base leading-relaxed text-muted-foreground">
          Responde una pregunta cada vez. Si fallas, vuelve en el repaso.
        </p>
        <div className="mt-4 flex justify-center">
          <EngineBadge documentId={current?.docId ?? null} />
        </div>
        <div className="flex justify-center">
          <StudyTabs current="preguntas" />
        </div>
      </section>

      {busy ? (
        <section className="mt-8 flex items-center justify-center gap-2 rounded-xl border border-line bg-surface p-8">
          <Loader2 className="h-5 w-5 animate-spin text-gold" aria-hidden="true" />
          <p className="font-serif text-base text-muted-foreground">
            Preparando tu academia local…
          </p>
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
            Sube un texto para extraer conceptos y preguntas.
          </p>
          <Link
            to="/sources"
            className="mt-5 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground hover:bg-primary/90"
          >
            Ir a Fuentes
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      ) : ordered.length === 0 ? (
        <section className="mt-8 rounded-xl border border-line bg-surface p-6 text-center">
          <h2 className="font-serif text-2xl text-foreground">Sin conceptos</h2>
          <p className="mx-auto mt-2 max-w-md font-serif text-sm leading-relaxed text-muted-foreground">
            No se han encontrado encabezados ni pasajes suficientes. Prueba con otro texto.
          </p>
          <Link
            to="/sources"
            className="mt-5 inline-flex items-center gap-2 rounded-md border border-gold/30 px-5 py-3 font-serif text-lg text-gold hover:bg-gold/10"
          >
            Revisar fuentes
          </Link>
        </section>
      ) : current ? (
        <div className="mt-8 space-y-4">
          <SessionProgress
            attempts={session.attempts}
            total={ordered.length}
            correct={session.correct}
            partial={session.partial}
            incorrect={session.incorrect}
          />

          {saveError ? (
            <p
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 p-3 font-serif text-base text-destructive-foreground"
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
            <p className="font-mono text-[10px] text-muted-foreground">
              Pregunta {currentIndex + 1} de {ordered.length}
            </p>
            <button
              type="button"
              onClick={nextQuestion}
              className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-2.5 font-mono text-xs text-foreground transition-colors hover:border-gold/40 hover:text-gold"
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
