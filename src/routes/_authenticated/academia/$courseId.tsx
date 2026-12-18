import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Lock,
  PlayCircle,
} from "lucide-react";

import { SiteShell } from "@/components/site-shell";
import { ACADEMY_COURSES, findCourse } from "@/lib/academia/catalog";
import { courseProgress } from "@/lib/academia/progress";
import { useAcademy } from "@/lib/academia/use-academy";
import { useAcademyCatalog } from "@/lib/academia/use-academy-catalog";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/_authenticated/academia/$courseId")({
  head: ({ params }) => {
    const course = findCourse(ACADEMY_COURSES, params.courseId);
    const title = course ? `${course.title} · Academia Lagrange` : "Academia Lagrange";
    return {
      meta: [
        { title },
        {
          name: "description",
          content: `Curso breve de filosofía crítica: ${params.courseId}. Lectura, ejercicio y certificado.`,
        },
        { property: "og:title", content: title },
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
      <SiteShell>
        <section className="pt-20 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold">Academia</p>
          <h1 className="mt-4 font-serif text-4xl text-foreground">Curso no encontrado</h1>
          <p className="mt-3 font-serif text-lg text-muted-foreground">
            Ese itinerario no existe o ha dejado de estar disponible.
          </p>
          <Link
            to="/academia"
            className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground"
          >
            Volver al catálogo
          </Link>
        </section>
      </SiteShell>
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
    <SiteShell>
      <section className="pt-12 sm:pt-16">
        <Link
          to="/academia"
          className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold hover:underline"
        >
          ← Catálogo
        </Link>
        <div className="mt-5 flex items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-gold">
            <GraduationCap className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              {course.subtitle}
            </p>
            <h1 className="mt-2 font-serif text-4xl leading-tight text-balance sm:text-5xl">
              {course.title}
            </h1>
          </div>
        </div>
        <p className="mt-5 max-w-2xl font-serif text-xl leading-relaxed text-muted-foreground">
          {course.description}
        </p>
        <p className="mt-3 max-w-2xl font-mono text-[11px] leading-relaxed text-gold">
          Cada módulo puede fundamentar la mayéutica en pasajes de las fuentes que hayas subido.
          Actívalo dentro de la lección; las citas se calculan en tu dispositivo.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            {course.lessons.length} módulos
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {course.minutes} min
          </span>
          <span className="rounded-full border border-gold/30 bg-gold/5 px-2.5 py-1 text-gold">
            Nivel {course.level}
          </span>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={start}
            disabled={authLoading || (authed && !ready)}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            <PlayCircle className="h-4 w-4" aria-hidden="true" />
            {progress.completedAll
              ? "Repasar el curso"
              : progress.enrolled
                ? "Continuar"
                : authed
                  ? "Inscribirme"
                  : "Entrar para inscribirme"}
          </button>
          {progress.enrolled ? (
            <Link
              to="/academia/progreso"
              className="inline-flex items-center justify-center gap-2 rounded-md border border-line px-5 py-3 font-serif text-lg text-foreground transition-colors hover:bg-accent"
            >
              Ver mi progreso
            </Link>
          ) : null}
          {progress.completedAll ? (
            <Link
              to="/academia/certificado/$courseId"
              params={{ courseId: course.id }}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-gold/30 px-5 py-3 font-serif text-lg text-gold transition-colors hover:bg-gold/10"
            >
              Ver certificado
            </Link>
          ) : null}
        </div>
      </section>

      <section className="mt-12 rounded-xl border border-line bg-surface p-5">
        <h2 className="font-serif text-2xl text-foreground">Qué vas a practicar</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {course.outcomes.map((outcome) => (
            <li key={outcome} className="flex gap-2 font-serif text-base text-muted-foreground">
              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              {outcome}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold">Itinerario</p>
            <h2 className="mt-2 font-serif text-3xl text-foreground">Tres módulos</h2>
          </div>
          {progress.enrolled ? (
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              {progress.completed}/{progress.total} completados
            </p>
          ) : null}
        </div>

        <ol className="mt-5 space-y-3">
          {course.lessons.map((lesson, index) => {
            const result = state.enrollments[course.id]?.lessons[lesson.id];
            const locked = !progress.enrolled;
            const content = (
              <>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-mono text-xs text-gold">
                  {result ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-serif text-xl text-foreground">{lesson.title}</span>
                  <span className="mt-0.5 block font-serif text-sm text-muted-foreground">
                    {lesson.summary}
                  </span>
                  <span className="mt-1 block font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    {lesson.focus} · {lesson.minutes} min
                    {result ? ` · ${result.score}/100` : ""}
                  </span>
                </span>
                {locked ? (
                  <Lock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                ) : (
                  <ArrowRight className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                )}
              </>
            );

            return (
              <li key={lesson.id}>
                {locked ? (
                  <Link
                    to="/auth"
                    search={{ redirect: courseHref }}
                    className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-gold/40"
                  >
                    {content}
                  </Link>
                ) : (
                  <Link
                    to="/academia/$courseId/$lessonId"
                    params={{ courseId: course.id, lessonId: lesson.id }}
                    className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-gold/40"
                  >
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </SiteShell>
  );
}
