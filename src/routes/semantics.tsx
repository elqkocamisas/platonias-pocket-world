import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertCircle,
  ArrowRight,
  Brain,
  CheckCircle2,
  ChevronDown,
  Clock,
  List,
  Loader2,
  Network,
  Play,
  Square,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { EngineBadge } from "@/components/llm/engine-badge";
import { SiteShell } from "@/components/site-shell";
import { PlatformSourceList } from "@/components/platform/platform-source-list";
import { ConceptDetailSheet, ConceptList, ConceptMap } from "@/components/semantics/concept-map";
import { EmptyState, LoadingState } from "@/components/workspace/state-panel";
import { StudyTabs } from "@/components/workspace/surface-tabs";
import { useWorkspaceSync } from "@/components/workspace/workspace-context";
import { createLlmProvider } from "@/lib/llm/create-provider";
import { llmGateway } from "@/lib/llm-gateway.functions";
import { useLlmConsent, useLlmHealth, useLlmSession, useOnlineStatus } from "@/lib/llm/hooks";
import { useRagCorpus } from "@/lib/rag-store";
import { buildTopicGraph } from "@/lib/semantics/graph";
import { estimateSemanticRun } from "@/lib/semantics/queue";
import { runSemanticDocument, runSemanticQuestionsForSection } from "@/lib/semantics/runner";
import { sectionizeDocumentInWorker } from "@/lib/semantics/sectioner-client";
import { useSemanticData } from "@/lib/semantics/store";
import type {
  DocumentSection,
  SemanticConcept,
  SemanticJob,
  SemanticProgress,
} from "@/lib/semantics/types";

export const Route = createFileRoute("/semantics")({
  head: () => ({
    meta: [
      { title: "Mapa conceptual · Lagrange Academia" },
      {
        name: "description",
        content:
          "Explora los conceptos de tus fuentes, sus relaciones y las citas que los sostienen.",
      },
    ],
  }),
  component: SemanticsPage,
});

const STATUS_LABEL: Record<SemanticJob["status"], string> = {
  queued: "Pendiente",
  running: "Preparando",
  done: "Listo",
  failed: "Con error",
  paused: "Pausado",
  cancelled: "Cancelado",
};

function StatusIcon({ status }: { status: SemanticJob["status"] }) {
  if (status === "done")
    return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />;
  if (status === "failed")
    return <XCircle className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />;
  if (status === "running")
    return <Loader2 className="h-3.5 w-3.5 animate-spin text-gold" aria-hidden="true" />;
  if (status === "paused")
    return <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />;
  return <Clock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />;
}

function formatSeconds(seconds: number): string {
  return seconds < 60 ? `${seconds} s` : `${Math.round(seconds / 60)} min`;
}

function SemanticsPage() {
  const corpus = useRagCorpus();
  const [docId, setDocId] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<SemanticProgress | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [questionBusyId, setQuestionBusyId] = useState<string | null>(null);
  const [view, setView] = useState<"map" | "list">("map");
  const [selectedConcept, setSelectedConcept] = useState<SemanticConcept | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const document =
    corpus.documents.find((item) => item.id === docId) ??
    corpus.documents.find((item) => item.active) ??
    corpus.documents[0];
  const [sections, setSections] = useState<DocumentSection[]>([]);
  const [sectioning, setSectioning] = useState(false);
  useEffect(() => {
    let active = true;
    if (!document) {
      setSections([]);
      setSectioning(false);
      return;
    }
    setSectioning(true);
    void sectionizeDocumentInWorker(document)
      .then((next) => {
        if (active) setSections(next);
      })
      .finally(() => {
        if (active) setSectioning(false);
      });
    return () => {
      active = false;
    };
  }, [document]);
  const estimate = useMemo(() => estimateSemanticRun(sections), [sections]);
  const semantic = useSemanticData(document?.id ?? null);
  const graph = useMemo(() => buildTopicGraph(semantic.data.concepts), [semantic.data.concepts]);
  useWorkspaceSync({
    document: document ? { id: document.id, name: document.name } : null,
    concept: "Mapa conceptual",
    nextReviewAt: null,
  });
  const { session, loading: authLoading } = useLlmSession();
  const online = useOnlineStatus();
  const health = useLlmHealth();
  const consent = useLlmConsent(document?.id);
  const callGateway = useServerFn(llmGateway);
  const provider = useMemo(
    () => createLlmProvider((request) => callGateway({ data: request })),
    [callGateway],
  );

  const canRun =
    Boolean(document) &&
    !sectioning &&
    sections.length > 0 &&
    Boolean(session) &&
    online &&
    consent.data === true &&
    health.data?.providerConfigured === true &&
    !running;

  const blockedReason = !document
    ? "Primero sube una fuente."
    : sectioning
      ? "Dividiendo el documento en partes…"
      : sections.length === 0
        ? "No se pudieron preparar las partes del documento."
        : !session
          ? "Inicia sesión para usar la IA con esta fuente."
          : !online
            ? "Sin conexión: no se puede preparar el análisis."
            : health.isError
              ? "No pudimos comprobar la conexión con la IA."
              : !health.data?.providerConfigured
                ? "La IA no está disponible ahora."
                : consent.isError
                  ? "No pudimos comprobar tu permiso para esta fuente."
                  : consent.data !== true
                    ? "Falta tu permiso para usar la IA con esta fuente."
                    : null;

  const start = async () => {
    if (!document || !canRun) return;
    setConfirming(false);
    setRunning(true);
    setError(null);
    setMessage(null);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const result = await runSemanticDocument(document, sections, {
        provider,
        signal: controller.signal,
        ...(health.data ? { dailyCap: health.data.dailyRequestLimit } : {}),
        onProgress: setProgress,
      });
      setMessage(
        result.stoppedReason === "done"
          ? `Listo: ${result.concepts.length} conceptos y ${result.questions.length} preguntas.`
          : result.stoppedReason === "cancelled"
            ? "Análisis cancelado. Puedes reanudarlo cuando quieras."
            : "Análisis pausado. Puedes reanudarlo cuando quieras.",
      );
      await semantic.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo completar el análisis.");
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  const generateQuestions = async (sectionId: string) => {
    const section = sections.find((item) => item.id === sectionId);
    if (!document || !section || !canRun) return;
    setRunning(true);
    setQuestionBusyId(section.id);
    setError(null);
    setMessage(null);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const result = await runSemanticQuestionsForSection(document, sections, section, {
        provider,
        signal: controller.signal,
        ...(health.data ? { dailyCap: health.data.dailyRequestLimit } : {}),
      });
      setMessage(
        result.stoppedReason === "done"
          ? `Preguntas preparadas para la parte ${section.index + 1}.`
          : "Preparación pausada. Puedes reanudarla cuando quieras.",
      );
      await semantic.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron preparar las preguntas.");
    } finally {
      setRunning(false);
      setQuestionBusyId(null);
      abortRef.current = null;
    }
  };

  const jobsBySection = new Map<string, SemanticJob[]>();
  for (const job of semantic.data.jobs) {
    jobsBySection.set(job.sectionId, [...(jobsBySection.get(job.sectionId) ?? []), job]);
  }

  return (
    <SiteShell>
      <section className="pt-6 sm:pt-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-widest text-gold">
              Mapa conceptual
            </p>
            <h1 className="mt-2 font-serif text-4xl text-foreground sm:text-5xl">
              Cómo se conectan las ideas
            </h1>
            <p className="mt-2 max-w-2xl font-serif text-base leading-relaxed text-muted-foreground">
              Explora los conceptos de una fuente y abre cada uno para leer su definición y la cita
              que lo sostiene.
            </p>
          </div>
          <EngineBadge documentId={document?.id ?? null} />
        </div>
        <StudyTabs current="conceptos" />
      </section>

      <section className="mt-5 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">Fuente</p>
            <h2 className="mt-1 truncate font-serif text-2xl text-foreground">
              {document?.name ?? "Sin fuente seleccionada"}
            </h2>
            <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">
              {semantic.data.concepts.length === 0
                ? "Todavía no hay conceptos preparados para esta fuente."
                : `${semantic.data.concepts.length} ${
                    semantic.data.concepts.length === 1 ? "concepto" : "conceptos"
                  } y ${semantic.data.questions.length} ${
                    semantic.data.questions.length === 1 ? "pregunta" : "preguntas"
                  } preparadas.`}
            </p>
          </div>
          <div
            role="group"
            aria-label="Vista del mapa conceptual"
            className="inline-flex rounded-xl border border-line bg-background p-1"
          >
            <button
              type="button"
              aria-pressed={view === "map"}
              onClick={() => setView("map")}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-2 font-sans text-xs font-bold transition-colors ${
                view === "map"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Network className="h-3.5 w-3.5" aria-hidden="true" />
              Mapa
            </button>
            <button
              type="button"
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-2 font-sans text-xs font-bold transition-colors ${
                view === "list"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Lista
            </button>
          </div>
        </div>

        {corpus.loading || semantic.loading ? (
          <LoadingState className="mt-4" label="Preparando el mapa…" rows={2} />
        ) : !document ? (
          <EmptyState
            compact
            className="mt-4"
            icon={Network}
            title="Todavía no hay una fuente"
            description="Sube un texto para preparar sus conceptos y ver cómo se conectan."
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
        ) : semantic.data.concepts.length === 0 ? (
          <EmptyState
            compact
            className="mt-4"
            icon={Network}
            title="Aún no hay conceptos"
            description="Prepara el análisis de esta fuente para extraer conceptos y relaciones."
            action={
              <a
                href="#analisis"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-3 font-sans text-sm font-bold text-primary-foreground hover:bg-primary/90"
              >
                Preparar análisis
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            }
          />
        ) : view === "map" ? (
          <ConceptMap concepts={semantic.data.concepts} onSelect={setSelectedConcept} />
        ) : (
          <ConceptList concepts={semantic.data.concepts} onSelect={setSelectedConcept} />
        )}

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-sans text-[10px] font-semibold text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-gold" aria-hidden="true" />
            Concepto
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-px w-5 bg-gold/60" aria-hidden="true" />
            Relación declarada
          </span>
          <span>Toca un concepto para ver su ficha.</span>
        </div>
      </section>

      <details
        id="analisis"
        className="mt-6 scroll-mt-24 rounded-2xl border border-line bg-surface"
        open={semantic.data.concepts.length === 0}
      >
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 p-4">
          <span>
            <span className="block font-serif text-xl text-foreground">
              Preparar o actualizar el análisis
            </span>
            <span className="mt-0.5 block font-sans text-xs text-muted-foreground">
              Opciones avanzadas para dividir la fuente y extraer conceptos.
            </span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
        </summary>
        <div className="border-t border-line p-4 sm:p-5">
          <section className="mt-6 rounded-xl border border-line bg-surface p-4">
            <h2 className="font-serif text-xl text-foreground">Fuentes del centro</h2>
            <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">
              Consulta qué fuentes están guardadas y en qué punto está su preparación.
            </p>
            <div className="mt-4">
              <PlatformSourceList compact />
            </div>
          </section>

          {corpus.loading || authLoading ? (
            <section className="mt-8 flex items-center justify-center gap-2 rounded-xl border border-line bg-surface p-8">
              <Loader2 className="h-5 w-5 animate-spin text-gold" aria-hidden="true" />
              <p className="font-serif text-base text-muted-foreground">Cargando tus fuentes…</p>
            </section>
          ) : !document ? (
            <section className="mt-8 rounded-xl border border-line bg-surface p-6 text-center">
              <h2 className="font-serif text-2xl text-foreground">No hay fuentes activas</h2>
              <p className="mx-auto mt-2 max-w-md font-serif text-base text-muted-foreground">
                Sube un texto para poder seccionarlo y procesarlo.
              </p>
              <Link
                to="/sources"
                className="mt-5 inline-flex rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground"
              >
                Ir a Fuentes
              </Link>
            </section>
          ) : (
            <div className="mt-8 space-y-5">
              <section className="rounded-xl border border-line bg-surface p-5">
                <label
                  htmlFor="semantic-document"
                  className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground"
                >
                  Fuente
                </label>
                <select
                  id="semantic-document"
                  value={document.id}
                  onChange={(event) => {
                    setDocId(event.target.value);
                    setMessage(null);
                    setError(null);
                    setProgress(null);
                  }}
                  className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 font-serif text-base text-foreground"
                >
                  {corpus.documents.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {item.chars.toLocaleString("es")} caracteres
                    </option>
                  ))}
                </select>

                <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ["Partes", estimate.sections],
                    ["Consultas", estimate.totalCalls],
                    ["Tiempo", formatSeconds(estimate.estimatedSeconds)],
                    ["Conceptos", semantic.data.concepts.length],
                  ].map(([label, value]) => (
                    <div
                      key={String(label)}
                      className="rounded-lg border border-line bg-background p-3 text-center"
                    >
                      <dt className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                        {label}
                      </dt>
                      <dd className="mt-1 font-serif text-xl text-gold">{value}</dd>
                    </div>
                  ))}
                </dl>

                <p className="mt-3 font-mono text-[10px] leading-relaxed text-muted-foreground">
                  {`Se harán unas ${estimate.conceptCalls} consultas de conceptos y ${estimate.questionCalls} de preguntas en la primera parte. El resto se prepara bajo demanda.`}
                </p>

                {blockedReason ? (
                  <p className="mt-4 flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 font-serif text-sm text-amber-800 dark:text-amber-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    {blockedReason}
                  </p>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {running ? (
                    <button
                      type="button"
                      onClick={() => abortRef.current?.abort()}
                      className="inline-flex items-center gap-2 rounded-md border border-destructive/40 px-4 py-2.5 font-mono text-xs text-destructive-foreground hover:bg-destructive/10"
                    >
                      <Square className="h-3.5 w-3.5" aria-hidden="true" />
                      Cancelar
                    </button>
                  ) : confirming ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void start()}
                        className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 font-mono text-xs text-primary-foreground"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        Empezar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirming(false)}
                        className="rounded-md border border-line px-4 py-2.5 font-mono text-xs text-muted-foreground"
                      >
                        Volver
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirming(true)}
                      disabled={!canRun}
                      className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 font-mono text-xs text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Brain className="h-3.5 w-3.5" aria-hidden="true" />
                      Preparar conceptos y preguntas
                    </button>
                  )}
                  <Link
                    to="/sources"
                    className="font-mono text-xs text-gold underline underline-offset-2"
                  >
                    Revisar fuentes
                  </Link>
                </div>

                {confirming ? (
                  <p className="mt-3 rounded-md border border-gold/30 bg-gold/5 p-3 font-serif text-sm text-foreground">
                    Se harán unas {estimate.totalCalls} consultas (
                    {formatSeconds(estimate.estimatedSeconds)}). Cada parte se prepara en orden y
                    puedes cancelar entre partes.
                  </p>
                ) : null}
              </section>

              {error ? (
                <div
                  role="alert"
                  className="rounded-md border border-destructive/40 bg-destructive/10 p-3 font-serif text-base text-destructive-foreground"
                >
                  <p>{error}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      void semantic.refresh();
                      if (canRun) void start();
                    }}
                    className="mt-3 rounded-md border border-destructive/50 px-3 py-1.5 font-mono text-[11px] text-destructive-foreground hover:bg-destructive/10 disabled:opacity-50"
                    disabled={running || sectioning}
                  >
                    Reintentar
                  </button>
                </div>
              ) : null}
              {message ? (
                <p
                  role="status"
                  className="rounded-md border border-gold/30 bg-gold/5 p-3 font-serif text-base text-foreground"
                >
                  {message}
                </p>
              ) : null}

              {progress ? (
                <section
                  className="rounded-xl border border-line bg-surface p-4"
                  aria-label="Progreso semántico"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                      Progreso
                    </p>
                    <p className="font-mono text-[11px] text-gold">
                      {progress.done} de {progress.total} tareas
                    </p>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={
                      progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0
                    }
                    className="mt-2 h-2 overflow-hidden rounded-full bg-accent"
                  >
                    <div
                      className="h-full rounded-full bg-gold transition-[width]"
                      style={{
                        width: `${progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </section>
              ) : null}

              <section className="rounded-xl border border-line bg-surface p-5">
                <h2 className="font-serif text-2xl text-foreground">Partes del documento</h2>
                <div className="mt-4 space-y-2">
                  {sectioning ? (
                    <p className="rounded-lg border border-line bg-background p-3 font-serif text-sm text-muted-foreground">
                      Dividiendo el documento en partes…
                    </p>
                  ) : null}
                  {sections.map((section) => {
                    const jobs = jobsBySection.get(section.id) ?? [];
                    return (
                      <div
                        key={section.id}
                        className="rounded-lg border border-line bg-background p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-serif text-base text-foreground">
                            Parte {section.index + 1}
                            {section.heading ? ` · ${section.heading}` : ""}
                          </p>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {section.charCount.toLocaleString("es")} caracteres
                          </span>
                        </div>
                        <ul className="mt-2 flex flex-wrap gap-3 font-mono text-[10px] text-muted-foreground">
                          {jobs.length === 0 ? <li>Sin tareas todavía</li> : null}
                          {jobs.map((job) => (
                            <li key={job.id} className="inline-flex items-center gap-1">
                              <StatusIcon status={job.status} />
                              {job.kind === "concepts" ? "Conceptos" : "Preguntas"}:{" "}
                              {STATUS_LABEL[job.status]}
                              {job.lastErrorCode ? ` (${job.lastErrorCode})` : ""}
                            </li>
                          ))}
                        </ul>
                        {section.index > 0 &&
                        semantic.data.concepts.some(
                          (concept) => concept.sectionId === section.id,
                        ) ? (
                          <button
                            type="button"
                            onClick={() => void generateQuestions(section.id)}
                            disabled={!canRun || questionBusyId === section.id}
                            className="mt-3 rounded-md border border-gold/30 px-3 py-1.5 font-mono text-[10px] text-gold hover:bg-gold/10 disabled:opacity-50"
                          >
                            {questionBusyId === section.id
                              ? "Preparando preguntas…"
                              : "Preparar preguntas de esta parte"}
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </section>

              {graph.topics.length > 0 ? (
                <section className="rounded-xl border border-line bg-surface p-5">
                  <h2 className="font-serif text-2xl text-foreground">
                    Relaciones entre conceptos
                  </h2>
                  <ul className="mt-4 space-y-2">
                    {graph.topics.map((topic) => (
                      <li key={topic} className="rounded-lg border border-line bg-background p-3">
                        <p className="font-serif text-base text-foreground">{topic}</p>
                        <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                          {graph.prerequisites[topic]?.length
                            ? `Se relaciona con: ${graph.prerequisites[topic]?.join(", ")}`
                            : "Sin relaciones declaradas"}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {semantic.data.concepts.length > 0 ? (
                <section className="rounded-xl border border-line bg-surface p-5">
                  <h2 className="font-serif text-2xl text-foreground">Conceptos</h2>
                  <ul className="mt-4 space-y-3">
                    {semantic.data.concepts.slice(0, 12).map((concept) => (
                      <li
                        key={concept.id}
                        className="rounded-lg border border-line bg-background p-3"
                      >
                        <p className="font-serif text-base text-foreground">{concept.label}</p>
                        <p className="mt-1 font-serif text-sm text-muted-foreground">
                          {concept.definition}
                        </p>
                        <p className="mt-2 border-l-2 border-gold/40 pl-3 font-serif text-xs italic text-muted-foreground">
                          «{concept.citation}»
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {semantic.data.questions.length > 0 ? (
                <section className="rounded-xl border border-line bg-surface p-5">
                  <h2 className="font-serif text-2xl text-foreground">Preguntas preparadas</h2>
                  <p className="mt-2 font-serif text-sm text-muted-foreground">
                    {semantic.data.questions.length} preguntas basadas en el texto. Se usarán en
                    Estudiar cuando la fuente esté autorizada.
                  </p>
                  <ul className="mt-4 space-y-2">
                    {semantic.data.questions.slice(0, 8).map((question) => (
                      <li
                        key={question.id}
                        className="rounded-lg border border-line bg-background p-3 font-serif text-sm text-foreground"
                      >
                        {question.prompt}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          )}
        </div>
      </details>

      <ConceptDetailSheet
        concept={selectedConcept}
        docName={document?.name ?? "Tu fuente"}
        onOpenChange={(open) => {
          if (!open) setSelectedConcept(null);
        }}
      />
    </SiteShell>
  );
}
