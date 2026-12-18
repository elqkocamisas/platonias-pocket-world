import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Award, BookOpen, GraduationCap } from "lucide-react";

import { SiteShell } from "@/components/site-shell";
import { courseProgress } from "@/lib/academia/progress";
import { useAcademy } from "@/lib/academia/use-academy";
import { useAcademyCatalog } from "@/lib/academia/use-academy-catalog";

export const Route = createFileRoute("/_authenticated/academia/progreso")({
  head: () => ({
    meta: [
      { title: "Mi progreso · Academia Lagrange" },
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
    <SiteShell>
      <section className="pt-12 sm:pt-16">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold">Academia</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">Mi progreso</h1>
        <p className="mt-3 max-w-xl font-serif text-lg text-muted-foreground">
          Tus cursos se guardan en tu cuenta. Puedes continuar donde lo dejaste o repetir un módulo
          para mejorar la nota.
        </p>

        <div className="mt-7 grid grid-cols-3 gap-2">
          {[
            [enrolled.length, "cursos"],
            [totalLessons, "módulos"],
            [`${average}/100`, "media"],
          ].map(([value, label]) => (
            <div
              key={label}
              className="rounded-xl border border-line bg-surface px-3 py-4 text-center"
            >
              <p className="font-serif text-3xl text-gold">{value}</p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                {label}
              </p>
            </div>
          ))}
        </div>

        {error ? (
          <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 font-mono text-[11px] text-destructive">
            {error}
          </p>
        ) : null}
        {syncing ? (
          <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            Sincronizando…
          </p>
        ) : null}
      </section>

      {!ready ? (
        <p className="mt-12 text-center font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Cargando tu academia…
        </p>
      ) : enrolled.length === 0 ? (
        <section className="mt-12 rounded-xl border border-line bg-surface p-6 text-center">
          <GraduationCap className="mx-auto h-8 w-8 text-gold" aria-hidden="true" />
          <h2 className="mt-3 font-serif text-2xl text-foreground">Todavía no hay cursos</h2>
          <p className="mx-auto mt-2 max-w-md font-serif text-base text-muted-foreground">
            Elige un itinerario, inscríbete y empieza por el módulo que más te interese.
          </p>
          <Link
            to="/academia"
            className="mt-5 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground"
          >
            Explorar la academia
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      ) : (
        <section className="mt-10 space-y-3">
          {enrolled.map(({ course, progress }) => (
            <article key={course.id} className="rounded-xl border border-line bg-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link
                    to="/academia/$courseId"
                    params={{ courseId: course.id }}
                    className="font-serif text-2xl text-foreground hover:text-gold"
                  >
                    {course.title}
                  </Link>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    {progress.completed}/{progress.total} módulos · media {progress.averageScore}
                    /100
                  </p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-gold">
                  {progress.completedAll ? (
                    <Award className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
              </div>

              <div className="mt-4 h-2 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-gold transition-[width]"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                {progress.nextLesson ? (
                  <Link
                    to="/academia/$courseId/$lessonId"
                    params={{ courseId: course.id, lessonId: progress.nextLesson.id }}
                    className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 font-serif text-base text-primary-foreground"
                  >
                    Continuar: {progress.nextLesson.title}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : null}
                {progress.completedAll ? (
                  <Link
                    to="/academia/certificado/$courseId"
                    params={{ courseId: course.id }}
                    className="inline-flex items-center gap-2 rounded-md border border-gold/30 px-4 py-2.5 font-serif text-base text-gold"
                  >
                    Ver certificado
                  </Link>
                ) : null}
              </div>
            </article>
          ))}

          {completedCourses.length > 0 ? (
            <p className="pt-2 text-center font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              {completedCourses.length} curso{completedCourses.length === 1 ? "" : "s"} completado
              {completedCourses.length === 1 ? "" : "s"}
            </p>
          ) : null}
        </section>
      )}

      <div className="mt-8 text-center">
        <Link to="/academia" className="font-mono text-xs text-gold hover:underline">
          Ver todos los cursos
        </Link>
      </div>
    </SiteShell>
  );
}
