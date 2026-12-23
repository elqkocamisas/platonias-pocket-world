import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  FileText,
  GraduationCap,
  Loader2,
  MessagesSquare,
  Target,
} from "lucide-react";
import { useMemo } from "react";

import { PersonalActivity } from "@/components/personal-activity";
import { SiteShell } from "@/components/site-shell";
import { useWorkspaceSync } from "@/components/workspace/workspace-context";
import { getMyDialogues } from "@/lib/account.functions";
import { isDue } from "@/lib/academy";
import { useAcademyStore } from "@/lib/academy-store";
import { courseProgress } from "@/lib/academia/progress";
import { useAcademy } from "@/lib/academia/use-academy";
import { useAcademyCatalog } from "@/lib/academia/use-academy-catalog";
import { formatNumber } from "@/lib/format";
import { useLlmSession } from "@/lib/llm/hooks";
import { buildPersonalActivity } from "@/lib/personal-area";
import { useRagCorpus } from "@/lib/rag-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Inicio · Lagrange Academia" },
      {
        name: "description",
        content: "Tu siguiente paso, tu actividad y tu progreso en un solo lugar.",
      },
      { property: "og:title", content: "Inicio · Lagrange Academia" },
      {
        property: "og:description",
        content: "Un shell, cuatro superficies y todo tu estudio en contexto.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Inicio,
});

function Inicio() {
  const { session } = useLlmSession();
  const corpus = useRagCorpus();
  const courses = useAcademyCatalog();
  const academyCourse = useAcademy();
  const academy = useAcademyStore(corpus.documents, corpus.loading);
  const fetchDialogues = useServerFn(getMyDialogues);

  const dialogues = useQuery({
    queryKey: ["my-dialogues"],
    queryFn: () => fetchDialogues(),
    enabled: Boolean(session),
  });

  const activeDocuments = corpus.documents.filter((document) => document.active);
  const activeDocument = activeDocuments[0] ?? corpus.documents[0] ?? null;
  const dueReviews = academy.reviews.filter((review) => isDue(review));
  const nextReviewAt =
    [...academy.reviews].sort((left, right) => left.dueAt.localeCompare(right.dueAt))[0]?.dueAt ??
    null;

  const enrolled = courses
    .map((course) => ({ course, progress: courseProgress(course, academyCourse.state) }))
    .filter((item) => item.progress.enrolled);
  const activeCourse =
    enrolled.find((item) => !item.progress.completedAll) ??
    enrolled[0] ??
    (courses[0]
      ? { course: courses[0], progress: courseProgress(courses[0], academyCourse.state) }
      : null);
  const nextLesson = activeCourse?.progress.nextLesson;

  useWorkspaceSync({
    document: activeDocument ? { id: activeDocument.id, name: activeDocument.name } : null,
    concept: nextLesson?.title ?? activeCourse?.course.title ?? null,
    nextReviewAt,
  });

  const activity = useMemo(
    () =>
      buildPersonalActivity({
        documents: corpus.documents,
        dialogues: dialogues.data ?? [],
        sessions: academy.sessions,
        academyState: academyCourse.state,
        courses,
      }),
    [academy.sessions, academyCourse.state, corpus.documents, courses, dialogues.data],
  );

  const busy = corpus.loading || academy.loading || !academyCourse.ready;
  const hasSources = activeDocuments.length > 0;

  const nextStep = busy
    ? {
        title: "Preparando tu espacio…",
        detail: "Leyendo tus fuentes y tu progreso local.",
        to: "/sources" as const,
        label: "Biblioteca",
        Icon: Loader2,
        courseId: undefined,
      }
    : !hasSources
      ? {
          title: "Sube tu primera fuente",
          detail: "La biblioteca alimenta las preguntas, las citas y el audio.",
          to: "/sources" as const,
          label: "Abrir biblioteca",
          Icon: FileText,
          courseId: undefined,
        }
      : dueReviews.length > 0
        ? {
            title: `Tienes ${formatNumber(dueReviews.length)} ${
              dueReviews.length === 1 ? "repaso pendiente" : "repasos pendientes"
            }`,
            detail: "El repaso SM-2 prioriza lo que estás a punto de olvidar.",
            to: "/study" as const,
            label: "Empezar repaso",
            Icon: CalendarClock,
            courseId: undefined,
          }
        : activeCourse && nextLesson
          ? {
              title: `Continúa «${activeCourse.course.title}»`,
              detail: `Siguiente módulo: ${nextLesson.title}`,
              to: "/academia" as const,
              label: "Continuar curso",
              Icon: GraduationCap,
              courseId: activeCourse.course.id,
            }
          : {
              title: "Haz una pregunta a tus fuentes",
              detail: "El tutor recupera pasajes y te devuelve una pregunta con evidencia.",
              to: "/dialogues" as const,
              label: "Abrir tutor",
              Icon: MessagesSquare,
              courseId: undefined,
            };

  const NextIcon = nextStep.Icon;

  return (
    <SiteShell>
      <section className="pt-8 sm:pt-10">
        <p className="font-mono text-[11px] uppercase tracking-widest text-gold">Inicio</p>
        <h1 className="mt-2 font-serif text-4xl text-foreground sm:text-5xl">Tu siguiente paso</h1>
        <p className="mt-2 max-w-xl font-serif text-base leading-relaxed text-muted-foreground">
          Un shell, cuatro superficies y el contexto de tu estudio siempre a mano.
        </p>
      </section>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="min-w-0">
          <section className="rounded-2xl border border-gold/25 bg-gold/5 p-5">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-gold/25 bg-surface">
                <NextIcon
                  className={`h-5 w-5 text-gold ${busy ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                  Siguiente paso
                </p>
                <h2 className="mt-1 font-serif text-3xl leading-tight text-foreground">
                  {nextStep.title}
                </h2>
                <p className="mt-2 font-serif text-base leading-relaxed text-muted-foreground">
                  {nextStep.detail}
                </p>
                {nextStep.courseId ? (
                  <Link
                    to="/academia/$courseId"
                    params={{ courseId: nextStep.courseId }}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-sans text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    {nextStep.label}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : (
                  <Link
                    to={nextStep.to}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-sans text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    {nextStep.label}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </section>

          <PersonalActivity
            items={activity}
            loading={busy || Boolean(session && dialogues.isLoading)}
          />
        </div>

        <aside className="space-y-4">
          <section
            aria-labelledby="progreso-widget"
            className="rounded-2xl border border-line bg-surface p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="progreso-widget" className="font-serif text-2xl text-foreground">
                Progreso
              </h2>
              <Link
                to="/progress"
                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-gold hover:underline"
              >
                Ver todo
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[
                { label: "Repasos", value: dueReviews.length, Icon: CalendarClock },
                { label: "Preguntas", value: academy.questions.length, Icon: Target },
                {
                  label: "Aciertos",
                  value: academy.attempts.filter(
                    (attempt) => attempt.evaluation.verdict === "correct",
                  ).length,
                  Icon: BookOpen,
                },
                { label: "Fuentes", value: activeDocuments.length, Icon: FileText },
              ].map(({ label, value, Icon }) => (
                <div key={label} className="rounded-xl border border-line bg-background p-3">
                  <Icon className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  <p className="mt-1 font-serif text-2xl text-gold">{formatNumber(value)}</p>
                  <p className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">Cursos</p>
            <h2 className="mt-1 font-serif text-2xl text-foreground">
              {courses.length} cursos disponibles
            </h2>
            <p className="mt-2 font-serif text-sm leading-relaxed text-muted-foreground">
              PAU, formación continua y oposiciones. Tu curso activo sigue disponible desde aquí.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                to="/academia"
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 font-sans text-xs font-bold text-primary-foreground"
              >
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                Catálogo
              </Link>
              <Link
                to="/study"
                className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 font-sans text-xs font-bold text-foreground hover:bg-accent"
              >
                <MessagesSquare className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                Practicar
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </SiteShell>
  );
}
