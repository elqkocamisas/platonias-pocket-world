import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, ChevronRight, Clock, GraduationCap, Lock, PlayCircle } from "lucide-react";

import { AcademyShell } from "@/components/academy/academy-shell";
import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
import { ACADEMY_CATALOG, findCourse } from "@/lib/academia/catalog";
import { courseProgress } from "@/lib/academia/progress";
import { useAcademy } from "@/lib/academia/use-academy";
import { useAcademyCatalog } from "@/lib/academia/use-academy-catalog";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/_authenticated/academia/$courseId/")({
  head: ({ params }) => {
    const course = findCourse(ACADEMY_CATALOG, params.courseId);
    const title = course
      ? `${course.title} · Academia multidisciplinar`
      : "Academia multidisciplinar";
    return {
      meta: [
        { title },
        {
          name: "description",
          content: `Curso breve de pensamiento crítico: ${params.courseId}. Lectura, ejercicio y certificado.`,
        },
        { property: "og:title", content: title },
        {
          property: "og:description",
          content: "Lectura, ejercicios, progreso y certificado de curso.",
        },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: CoursePage,
});

function CoursePage() {
  const { courseId } = Route.useParams();
  const courses = useAcademyCatalog();
  const course = findCourse(courses, courseId);
  const { session, loading: authLoading } = useAuth();
  const { state, ready, enroll } = useAcademy();
  const navigate = useNavigate();

  if (!course) {
    return (
      <AcademyShell backTo="/academia" backLabel="Cursos">
        <section className="pt-16 text-center">
          <h1 className="font-serif text-3xl text-foreground">Sin curso</h1>
          <Link
            to="/academia"
            className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 font-serif text-base text-primary-foreground"
          >
            Cursos
          </Link>
        </section>
      </AcademyShell>
    );
  }

  const progress = courseProgress(course, state);
  const authed = Boolean(session);
  const firstLesson = course.lessons[0];
  const nextLessonId = progress.nextLesson?.id ?? firstLesson?.id;
  const courseHref = `/academia/${course.id}`;

  const start = () => {
    if (!authed) {
      void navigate({ to: "/auth", search: { redirect: courseHref } });
      return;
    }
    if (!progress.enrolled) enroll(course.id);
    if (nextLessonId) {
      void navigate({
        to: "/academia/$courseId/$lessonId",
        params: { courseId: course.id, lessonId: nextLessonId },
      });
    }
  };

  return (
    <AcademyShell backTo="/academia" backLabel="Cursos">
      <section className="pt-6 sm:pt-8">
        <Breadcrumbs
          items={[
            { label: "Inicio", to: "/" },
            { label: "Academia", to: "/academia" },
            { label: "Curso" },
          ]}
        />
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
          {course.subtitle}
        </p>
        <div className="mt-2 flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-gold">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="font-serif text-3xl leading-tight text-balance sm:text-4xl">
              {course.title}
            </h1>
            <p className="mt-1 font-serif text-sm leading-relaxed text-muted-foreground">
              {course.description}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          <span className="rounded-full border border-line px-2 py-1">
            {course.lessons.length} módulos
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-1">
            <Clock className="h-3 w-3" aria-hidden="true" />
            {course.minutes} min
          </span>
          <span className="rounded-full border border-gold/30 bg-gold/5 px-2 py-1 text-gold">
            Nivel {course.level}
          </span>
        </div>

        {progress.enrolled ? (
          <div className="mt-5 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-gold transition-[width]"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
            <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
              {progress.completed}/{progress.total}
            </span>
          </div>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={start}
            disabled={authLoading || (authed && !ready)}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2.5 font-mono text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
            {progress.completedAll
              ? "Repasar"
              : progress.enrolled
                ? "Continuar"
                : authed
                  ? "Inscribirme"
                  : "Entrar para inscribirme"}
          </button>
          {progress.enrolled ? (
            <Link
              to="/academia/progreso"
              className="inline-flex items-center gap-1.5 rounded-md border border-line px-3.5 py-2.5 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground"
            >
              Progreso
            </Link>
          ) : null}
          {progress.completedAll ? (
            <Link
              to="/academia/certificado/$courseId"
              params={{ courseId: course.id }}
              className="inline-flex items-center gap-1.5 rounded-md border border-gold/30 px-3.5 py-2.5 font-mono text-[11px] text-gold transition-colors hover:bg-gold/10"
            >
              Certificado
            </Link>
          ) : null}
        </div>
      </section>

      <section className="mt-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-serif text-xl text-foreground">Módulos</h2>
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            {progress.completed}/{progress.total}
          </p>
        </div>

        <ol className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {course.lessons.map((lesson, index) => {
            const result = state.enrollments[course.id]?.lessons[lesson.id];
            const locked = !progress.enrolled;
            const content = (
              <>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line font-mono text-[11px] text-gold">
                  {result?.verdict === "correct" ? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-serif text-lg leading-tight text-foreground">
                    {lesson.title}
                  </span>
                  <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    {lesson.focus} · {lesson.minutes} min
                    {result ? ` · ${result.score}/100` : ""}
                  </span>
                </span>
                {locked ? (
                  <Lock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                ) : (
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
              </>
            );

            return (
              <li key={lesson.id}>
                {locked ? (
                  <Link
                    to="/academia/$courseId/$lessonId"
                    params={{ courseId: course.id, lessonId: lesson.id }}
                    className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-accent/60"
                  >
                    {content}
                  </Link>
                ) : (
                  <Link
                    to="/academia/$courseId/$lessonId"
                    params={{ courseId: course.id, lessonId: lesson.id }}
                    className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-accent/60"
                  >
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <details className="mt-6 rounded-xl border border-line bg-surface p-4">
        <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          Qué vas a practicar
        </summary>
        <ul className="mt-3 space-y-1.5">
          {course.outcomes.map((outcome) => (
            <li key={outcome} className="flex gap-2 font-serif text-sm text-muted-foreground">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
              {outcome}
            </li>
          ))}
        </ul>
      </details>

      <p className="mt-6 text-center font-mono text-[10px] leading-relaxed text-muted-foreground">
        Cada módulo puede fundamentarse en tus fuentes.{" "}
        <Link to="/sources" className="text-gold hover:underline">
          Gestionar fuentes
        </Link>
      </p>
    </AcademyShell>
  );
}
