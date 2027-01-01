import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, CircleAlert, Clock, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";

import { RagLessonPanel } from "@/components/academy/rag-lesson-panel";
import { AcademyShell } from "@/components/academy/academy-shell";
import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
import { findCourse, findLesson } from "@/lib/academia/catalog";
import { courseProgress } from "@/lib/academia/progress";
import {
  citationsFromHits,
  groundingFromHits,
  groundedLessonPrompt,
  retrieveLessonContext,
} from "@/lib/academia/rag";
import type { CompleteLessonOutput } from "@/lib/academia/use-academy";
import { useAcademy } from "@/lib/academia/use-academy";
import { useAcademyCatalog } from "@/lib/academia/use-academy-catalog";
import { useCorpusEnabled, useRagCorpus } from "@/lib/rag-store";

export const Route = createFileRoute("/_authenticated/academia/$courseId/$lessonId")({
  head: () => ({
    meta: [
      { title: "Módulo · Academia multidisciplinar" },
      {
        name: "description",
        content: "Lectura, ejercicio y feedback de la Academia multidisciplinar.",
      },
      { property: "og:title", content: "Módulo · Academia multidisciplinar" },
      { property: "og:description", content: "Lectura, ejercicio y evaluación de tus módulos." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LessonPage,
});

function LessonPage() {
  const { courseId, lessonId } = Route.useParams();
  const courses = useAcademyCatalog();
  const course = findCourse(courses, courseId);
  const lesson = course ? findLesson(course, lessonId) : undefined;
  const { state, ready, syncing, error, enroll, completeLesson } = useAcademy();
  const [answer, setAnswer] = useState("");
  const [output, setOutput] = useState<CompleteLessonOutput | null>(null);
  const corpus = useRagCorpus();
  const [usarFuentes, setUsarFuentes] = useCorpusEnabled();
  const hasSources = corpus.stats.activeDocuments > 0;
  const sourcesEnabled = usarFuentes && hasSources;
  const hits = useMemo(
    () => (sourcesEnabled && lesson ? retrieveLessonContext(corpus.index, lesson) : []),
    [corpus.index, lesson, sourcesEnabled],
  );
  const citations = useMemo(() => (lesson ? citationsFromHits(hits, lesson) : []), [hits, lesson]);
  const grounding = useMemo(
    () => (lesson ? groundingFromHits(hits, lesson) : { terms: [] }),
    [hits, lesson],
  );
  const prompt = lesson ? groundedLessonPrompt(lesson, citations) : "";

  if (!course || !lesson) {
    return (
      <AcademyShell backTo="/academia" backLabel="Academia">
        <section className="pt-20 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold">Academia</p>
          <h1 className="mt-4 font-serif text-4xl text-foreground">Módulo no encontrado</h1>
          <Link
            to="/academia"
            className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground"
          >
            Volver al catálogo
          </Link>
        </section>
      </AcademyShell>
    );
  }

  const progress = courseProgress(course, state);
  const enrollment = state.enrollments[course.id];
  const existing = enrollment?.lessons[lesson.id];
  const nextLesson = output ? courseProgress(course, output.state).nextLesson : progress.nextLesson;
  const completedAll = output
    ? courseProgress(course, output.state).completedAll
    : progress.completedAll;
  const words = answer.trim() ? answer.trim().split(/\s+/).length : 0;

  const submit = () => {
    if (!answer.trim()) return;
    const next = completeLesson(
      course,
      lesson,
      answer,
      sourcesEnabled && grounding.terms.length > 0
        ? { terms: grounding.terms, source: grounding.source }
        : undefined,
    );
    setOutput(next);
  };

  if (!ready) {
    return (
      <AcademyShell backTo="/academia" backLabel="Academia">
        <p className="pt-20 text-center font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Cargando tu progreso…
        </p>
      </AcademyShell>
    );
  }

  if (!progress.enrolled) {
    return (
      <AcademyShell backTo="/academia" backLabel="Academia">
        <section className="pt-16 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold">Módulo</p>
          <h1 className="mt-4 font-serif text-4xl text-foreground">{lesson.title}</h1>
          <p className="mx-auto mt-3 max-w-lg font-serif text-lg text-muted-foreground">
            Para abrir este módulo necesitas inscribirte en el curso. La inscripción es gratuita y
            guarda tu progreso en tu cuenta.
          </p>
          <button
            type="button"
            onClick={() => enroll(course.id)}
            className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground"
          >
            Inscribirme en {course.title}
          </button>
          <div className="mt-4">
            <Link
              to="/academia/$courseId"
              params={{ courseId: course.id }}
              className="font-mono text-xs text-gold hover:underline"
            >
              Ver el itinerario completo
            </Link>
          </div>
        </section>
      </AcademyShell>
    );
  }

  return (
    <AcademyShell backTo="/academia" backLabel="Academia">
      <section className="pt-6 sm:pt-10">
        <Breadcrumbs
          items={[
            { label: "Inicio", to: "/" },
            { label: "Academia", to: "/academia" },
            { label: "Módulo" },
          ]}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/academia/$courseId"
            params={{ courseId: course.id }}
            className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold hover:underline"
          >
            ← {course.title}
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            {progress.completed}/{progress.total} módulos
          </span>
        </div>

        <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          {lesson.focus} · {lesson.minutes} min
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-tight text-balance sm:text-5xl">
          {lesson.title}
        </h1>
        <p className="mt-3 font-serif text-xl text-muted-foreground">{lesson.summary}</p>

        <div className="mt-6 space-y-3">
          {lesson.reading.map((paragraph, index) => (
            <p
              key={index}
              className="font-serif text-lg leading-relaxed text-muted-foreground first:text-foreground"
            >
              {paragraph}
            </p>
          ))}
        </div>

        <RagLessonPanel
          corpus={corpus}
          lesson={lesson}
          enabled={sourcesEnabled}
          onEnabledChange={setUsarFuentes}
          hits={hits}
          citations={citations}
        />

        <section className="mt-6 rounded-xl border border-gold/25 bg-gold/5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">Ejercicio</p>
            {citations.length > 0 ? (
              <span className="rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-gold">
                Fuentes
              </span>
            ) : null}
          </div>
          <h2 className="mt-2 font-serif text-2xl leading-snug text-foreground">{prompt}</h2>
          <p className="mt-2 font-serif text-base text-muted-foreground">
            Mínimo {lesson.minWords} palabras. No busques la respuesta correcta: busca una respuesta
            situada.
          </p>

          <textarea
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            rows={7}
            maxLength={6000}
            aria-label="Tu respuesta al módulo"
            placeholder="Escribe tu respuesta…"
            className="mt-4 w-full rounded-lg border border-line bg-background px-4 py-3 font-serif text-lg leading-relaxed text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-gold/50"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            <span>
              {words} palabras · {answer.length}/6000
            </span>
            <span>{syncing ? "Guardando…" : "Se guarda en tu cuenta"}</span>
          </div>

          <button
            type="button"
            onClick={submit}
            disabled={!answer.trim() || syncing}
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            {existing ? "Repetir módulo" : "Cerrar módulo"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          {error ? (
            <p className="mt-3 flex items-center gap-2 font-mono text-[11px] text-destructive">
              <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />
              {error}
            </p>
          ) : null}
        </section>

        {output ? (
          <section
            className={`mt-6 rounded-xl border p-5 ${
              output.evaluation.verdict === "correct"
                ? "border-emerald-500/30 bg-emerald-500/5"
                : output.evaluation.verdict === "partial"
                  ? "border-gold/30 bg-gold/5"
                  : "border-destructive/30 bg-destructive/5"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                Resultado
              </p>
              <span className="font-serif text-3xl text-gold">{output.evaluation.score}/100</span>
            </div>
            <p className="mt-2 font-serif text-lg text-foreground">
              {output.evaluation.verdict === "correct"
                ? "Módulo cerrado"
                : output.evaluation.verdict === "partial"
                  ? "Módulo parcial"
                  : "Todavía no cierra"}
            </p>
            <p className="mt-2 font-serif text-base leading-relaxed text-muted-foreground">
              {output.evaluation.feedback}
            </p>
            {output.evaluation.grounded ? (
              <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                {output.evaluation.groundingMatched.length > 0
                  ? `Pasaje conectado · ${output.evaluation.groundingMatched.slice(0, 4).join(" · ")}`
                  : "Todavía sin conexión explícita con el pasaje recuperado"}
              </p>
            ) : null}
            {output.evaluation.missing.length > 0 ? (
              <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Falta conectar: {output.evaluation.missing.join(" · ")}
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-3">
              {nextLesson ? (
                <Link
                  to="/academia/$courseId/$lessonId"
                  params={{ courseId: course.id, lessonId: nextLesson.id }}
                  className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 font-serif text-base text-primary-foreground"
                >
                  Siguiente módulo
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : null}
              {completedAll ? (
                <Link
                  to="/academia/certificado/$courseId"
                  params={{ courseId: course.id }}
                  className="inline-flex items-center gap-2 rounded-md border border-gold/30 px-4 py-2.5 font-serif text-base text-gold"
                >
                  Ver certificado
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => setOutput(null)}
                className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-2.5 font-serif text-base text-foreground"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Revisar respuesta
              </button>
            </div>
          </section>
        ) : existing ? (
          <section className="mt-6 rounded-xl border border-line bg-surface p-5">
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              {existing.verdict === "correct" ? "Módulo ya completado" : "Intento guardado"} ·{" "}
              {existing.score}/100
            </p>
            <p className="mt-2 font-serif text-base text-muted-foreground">
              Puedes repetirlo para mejorar la nota. El certificado usa la última puntuación.
            </p>
          </section>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center gap-4 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {lesson.minutes} min
          </span>
          <Link to="/academia/progreso" className="text-gold hover:underline">
            Progreso
          </Link>
        </div>
      </section>
    </AcademyShell>
  );
}
