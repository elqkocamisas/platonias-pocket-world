import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Award, ChevronRight } from "lucide-react";

import { AcademyShell } from "@/components/academy/academy-shell";
import { courseProgress } from "@/lib/academia/progress";
import { useAcademy } from "@/lib/academia/use-academy";
import { useAcademyCatalog } from "@/lib/academia/use-academy-catalog";

export const Route = createFileRoute("/_authenticated/academia/progreso")({
  head: () => ({
    meta: [
      { title: "Mi progreso · Academia multidisciplinar" },
      { name: "description", content: "Tus cursos, módulos completados y certificados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AcademyProgress,
});

function AcademyProgress() {
  const courses = useAcademyCatalog();
  const { state, ready, syncing, error } = useAcademy();

  const enrolled = courses
    .map((course) => ({ course, progress: courseProgress(course, state) }))
    .filter((item) => item.progress.enrolled);
  const completedCourses = enrolled.filter((item) => item.progress.completedAll);
  const totalLessons = enrolled.reduce((total, item) => total + item.progress.completed, 0);
  const average =
    enrolled.length === 0
      ? 0
      : Math.round(
          enrolled.reduce((total, item) => total + item.progress.averageScore, 0) / enrolled.length,
        );

  return (
    <AcademyShell backTo="/academia" backLabel="Academia">
      <section className="pt-8 sm:pt-10">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">Academia</p>
        <h1 className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">Tu progreso</h1>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          <span>
            <span className="font-serif text-2xl text-gold">{enrolled.length}</span> cursos
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <span className="font-serif text-2xl text-gold">{totalLessons}</span> módulos
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <span className="font-serif text-2xl text-gold">{average}</span> media
          </span>
          {syncing ? <span className="text-gold">Guardando…</span> : null}
        </div>

        {error ? (
          <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 font-mono text-[11px] text-destructive">
            {error}
          </p>
        ) : null}
      </section>

      {!ready ? (
        <p className="mt-12 text-center font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          Cargando…
        </p>
      ) : enrolled.length === 0 ? (
        <section className="mt-8 rounded-xl border border-line bg-surface p-6 text-center">
          <p className="font-serif text-lg text-foreground">Todavía no hay cursos.</p>
          <p className="mt-1 font-serif text-sm text-muted-foreground">
            Elige un itinerario y empieza por el primer módulo.
          </p>
          <Link
            to="/academia"
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2.5 font-mono text-[11px] text-primary-foreground"
          >
            Ver cursos
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </section>
      ) : (
        <section className="mt-6">
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {enrolled.map(({ course, progress }) => (
              <li key={course.id}>
                <Link
                  to="/academia/$courseId"
                  params={{ courseId: course.id }}
                  className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-accent/60"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-gold">
                    {progress.completedAll ? (
                      <Award className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <span className="font-mono text-[10px]">{progress.percent}%</span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-serif text-lg text-foreground">
                      {course.title}
                    </span>
                    <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                      {progress.completed}/{progress.total} módulos · media {progress.averageScore}
                      /100
                    </span>
                    <span className="mt-2 block h-1 overflow-hidden rounded-full bg-line">
                      <span
                        className="block h-full rounded-full bg-gold"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </span>
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            <span>
              {completedCourses.length} curso{completedCourses.length === 1 ? "" : "s"} completado
              {completedCourses.length === 1 ? "" : "s"}
            </span>
            <Link to="/academia" className="text-gold hover:underline">
              Ver todos
            </Link>
          </div>
        </section>
      )}
    </AcademyShell>
  );
}
