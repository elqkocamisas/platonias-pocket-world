import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  FileText,
  GraduationCap,
  LibraryBig,
  Loader2,
  MessagesSquare,
  School,
  Target,
} from "lucide-react";
import { useMemo } from "react";

import { SupportServices } from "@/components/navigation/support-services";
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
      { title: "Inicio · Lagrange" },
      { name: "description", content: "Tu estudio, tus fuentes y tu progreso." },
      { property: "og:title", content: "Inicio · Lagrange" },
      { property: "og:description", content: "Tu estudio, tus fuentes y tu progreso." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Inicio,
});

const QUICK_ACTIONS = [
  { label: "Biblioteca", to: "/sources" as const, Icon: LibraryBig },
  { label: "Aprender", to: "/aprender" as const, Icon: BookOpen },
  { label: "Academia", to: "/academia" as const, Icon: School },
];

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
        title: "Cargando…",
        to: "/sources" as const,
        label: "Biblioteca",
        Icon: Loader2,
        courseId: undefined,
      }
    : !hasSources
      ? {
          title: "Sube una fuente",
          to: "/sources" as const,
          label: "Abrir biblioteca",
          Icon: FileText,
          courseId: undefined,
        }
      : dueReviews.length > 0
        ? {
            title: `${formatNumber(dueReviews.length)} ${dueReviews.length === 1 ? "repaso" : "repasos"}`,
            to: "/aprender/repaso" as const,
            label: "Repasar",
            Icon: CalendarClock,
            courseId: undefined,
          }
        : activeCourse && nextLesson
          ? {
              title: `Continúa «${activeCourse.course.title}»`,
              to: "/academia" as const,
              label: "Continuar",
              Icon: GraduationCap,
              courseId: activeCourse.course.id,
            }
          : {
              title: "Estudia con tus fuentes",
              to: "/aprender/estudio" as const,
              label: "Estudiar",
              Icon: MessagesSquare,
              courseId: undefined,
            };

  const NextIcon = nextStep.Icon;

  return (
    <SiteShell>
      <section className="pt-8 sm:pt-10">
        <p className="font-mono text-[11px] uppercase tracking-widest text-gold">Ahora</p>
        <h1 className="mt-2 max-w-3xl font-serif text-4xl leading-tight text-foreground sm:text-5xl">
          {nextStep.title}
        </h1>
        <div className="mt-5">
          {nextStep.courseId ? (
            <Link
              to="/academia/$courseId"
              params={{ courseId: nextStep.courseId }}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-3 font-sans text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {nextStep.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <Link
              to={nextStep.to}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-3 font-sans text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {nextStep.label}
              <NextIcon className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} aria-hidden="true" />
            </Link>
          )}
        </div>
      </section>

      <section className="mt-8" aria-labelledby="accesos-title">
        <h2 id="accesos-title" className="font-serif text-2xl text-foreground">
          Accesos
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {QUICK_ACTIONS.map(({ label, to, Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex min-h-24 flex-col justify-between rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-gold/40 hover:bg-accent/40"
            >
              <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
              <span className="mt-4 font-serif text-xl text-foreground">{label}</span>
            </Link>
          ))}
        </div>
      </section>

      <SupportServices className="mt-8" />

      <section className="mt-8" aria-labelledby="progreso-title">
        <div className="flex items-center justify-between gap-3">
          <h2 id="progreso-title" className="font-serif text-2xl text-foreground">
            Progreso
          </h2>
          <Link
            to="/aprender/progreso"
            className="inline-flex items-center gap-1 font-sans text-xs font-bold text-primary hover:underline"
          >
            Ver
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: "Repasos", value: dueReviews.length, Icon: CalendarClock },
            { label: "Preguntas", value: academy.questions.length, Icon: Target },
            {
              label: "Aciertos",
              value: academy.attempts.filter((attempt) => attempt.evaluation.verdict === "correct")
                .length,
              Icon: BookOpen,
            },
            { label: "Fuentes", value: activeDocuments.length, Icon: FileText },
          ].map(({ label, value, Icon }) => (
            <div key={label} className="rounded-2xl border border-line bg-surface p-4">
              <Icon className="h-4 w-4 text-gold" aria-hidden="true" />
              <p className="mt-2 font-serif text-3xl text-foreground">{formatNumber(value)}</p>
              <p className="mt-0.5 font-sans text-[11px] font-semibold text-muted-foreground">
                {label}
              </p>
            </div>
          ))}
        </div>
      </section>

      <PersonalActivity
        items={activity}
        loading={busy || Boolean(session && dialogues.isLoading)}
      />
    </SiteShell>
  );
}
