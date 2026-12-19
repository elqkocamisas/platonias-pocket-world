import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight, Clock, Database, GraduationCap } from "lucide-react";

import { AcademyShell } from "@/components/academy/academy-shell";
import { totalLessons } from "@/lib/academia/catalog";
import { courseProgress } from "@/lib/academia/progress";
import { useAcademy } from "@/lib/academia/use-academy";
import { useAcademyCatalog } from "@/lib/academia/use-academy-catalog";
import { formatNumber } from "@/lib/format";
import { useRagCorpus } from "@/lib/rag-store";

export const Route = createFileRoute("/_authenticated/academia/")({
  head: () => ({
    meta: [
      { title: "Academia multidisciplinar · Lagrange Workspace" },
      {
        name: "description",
        content:
          "Cursos breves de pensamiento crítico con lectura, ejercicio y certificado. Aprende a nombrar los mecanismos de poder que atraviesan tu vida.",
      },
      { property: "og:title", content: "Academia multidisciplinar · Lagrange Workspace" },
      {
        property: "og:description",
        content: "Una academia online para leer, preguntar y aplicar pensamiento crítico.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AcademyCatalog,
});

function AcademyCatalog() {
  const courses = useAcademyCatalog();
  const { state, ready } = useAcademy();
  const corpus = useRagCorpus();
  const lessons = totalLessons(courses);

  const enrolled = courses
    .map((course) => ({ course, progress: courseProgress(course, state) }))
    .filter((item) => item.progress.enrolled);
  const active =
    enrolled.find((item) => !item.progress.completedAll && item.progress.nextLesson) ??
    enrolled.find((item) => !item.progress.completedAll) ??
    enrolled[0] ??
    (courses[0] ? { course: courses[0], progress: courseProgress(courses[0], state) } : null);
  const activeLesson = active?.progress.nextLesson ?? active?.course.lessons[0];
  const activeHref = active
    ? activeLesson
      ? `/academia/${active.course.id}/${activeLesson.id}`
      : `/academia/${active.course.id}`
    : "/academia";

  return (
    <AcademyShell backTo="/" backLabel="Inicio">
      <section className="pt-8 sm:pt-10">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
          Academia privada
        </p>
        <h1 className="mt-2 font-serif text-3xl leading-tight text-balance sm:text-4xl">
          Una cosa a la vez.
        </h1>
        <p className="mt-2 max-w-lg font-serif text-base leading-relaxed text-muted-foreground">
          Lee, responde y cierra un módulo. Tu tutor sigue el avance y las fuentes que subas pueden
          fundamentar cada pregunta.
        </p>
      </section>

      {ready && active ? (
        <section className="mt-7 rounded-xl border border-gold/25 bg-gold/5 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                {active.progress.enrolled ? "Continuar" : "Empezar"}
              </p>
              <h2 className="mt-1.5 font-serif text-2xl leading-tight text-foreground">
                {active.course.title}
              </h2>
              <p className="mt-1 font-serif text-sm text-muted-foreground">
                {activeLesson?.title ?? "Abre el itinerario"}
              </p>
            </div>
            <Link
              to={activeHref}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 font-mono text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {active.progress.enrolled ? "Seguir" : "Entrar"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-3 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-gold transition-[width]"
                style={{ width: `${active.progress.percent}%` }}
              />
            </div>
            <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
              {active.progress.completed}/{active.progress.total}
            </span>
          </div>
        </section>
      ) : null}

      <section className="mt-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-serif text-xl text-foreground">Cursos</h2>
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            {courses.length} · {lessons} módulos
          </p>
        </div>

        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {courses.map((course, index) => {
            const progress = courseProgress(course, state);
            return (
              <li key={course.id}>
                <Link
                  to="/academia/$courseId"
                  params={{ courseId: course.id }}
                  className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-accent/60"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line font-mono text-[11px] text-gold">
                    {progress.enrolled ? `${progress.percent}%` : index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-serif text-lg leading-tight text-foreground">
                      {course.title}
                    </span>
                    <span className="mt-0.5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                      <span>Nivel {course.level}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {course.minutes} min
                      </span>
                    </span>
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <details className="mt-6 rounded-xl border border-line bg-surface p-4">
        <summary className="flex cursor-pointer items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          <Database className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
          RAG local ·{" "}
          {corpus.stats.activeDocuments > 0
            ? `${formatNumber(corpus.stats.activeDocuments)} ${
                corpus.stats.activeDocuments === 1 ? "fuente" : "fuentes"
              } · ${formatNumber(corpus.stats.chunks)} fragmentos`
            : "sin fuentes"}
        </summary>
        <p className="mt-2 font-serif text-sm leading-relaxed text-muted-foreground">
          {corpus.stats.activeDocuments > 0
            ? "Cada módulo puede recuperar pasajes de tus fuentes y pedirte que respondas sobre ellos. Todo se calcula en este dispositivo."
            : "Sube un ensayo, un capítulo o tus notas para que los módulos recuperen pasajes y el diálogo guiado deje de ser abstracto."}
        </p>
        <Link
          to="/sources"
          className="mt-2 inline-flex items-center gap-1.5 font-mono text-[11px] text-gold hover:underline"
        >
          {corpus.stats.activeDocuments > 0 ? "Gestionar fuentes" : "Subir la primera fuente"}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </details>

      <p className="mt-6 flex items-center justify-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        <GraduationCap className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
        Certificado al cerrar los {active?.course.lessons.length ?? 3} módulos
      </p>
    </AcademyShell>
  );
}
