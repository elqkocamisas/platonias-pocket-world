import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Clock3, Layers3 } from "lucide-react";

import type { AcademyCourse, CourseProgress } from "@/lib/academia/types";

const TRACK_STYLES: Record<AcademyCourse["track"], { badge: string; bar: string; label: string }> =
  {
    pau: { badge: "bg-track-pau/10 text-track-pau", bar: "bg-track-pau", label: "PAU" },
    cursos: {
      badge: "bg-track-cursos/10 text-track-cursos",
      bar: "bg-track-cursos",
      label: "Curso",
    },
    oposiciones: {
      badge: "bg-track-oposiciones/10 text-track-oposiciones",
      bar: "bg-track-oposiciones",
      label: "Oposiciones",
    },
  };

export function CourseCard({
  course,
  progress,
}: {
  course: AcademyCourse;
  progress?: CourseProgress;
}) {
  const track = TRACK_STYLES[course.track];

  return (
    <Link
      to="/academia/$courseId"
      params={{ courseId: course.id }}
      className="group flex h-full min-w-0 flex-col rounded-2xl border border-line bg-surface p-5 shadow-paper transition-[transform,border-color] hover:-translate-y-0.5 hover:border-primary/40 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <span
          className={`rounded-full px-3 py-1 font-sans text-[11px] font-bold uppercase tracking-[0.12em] ${track.badge}`}
        >
          {track.label}
        </span>
        <ArrowUpRight
          className="h-5 w-5 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
          aria-hidden="true"
        />
      </div>
      <h3 className="mt-5 font-serif text-3xl leading-[1.05] text-foreground text-balance">
        {course.title}
      </h3>
      <p className="mt-3 flex-1 font-sans text-sm leading-6 text-muted-foreground">
        {course.description}
      </p>

      {progress?.enrolled ? (
        <div className="mt-5">
          <div className="flex items-center justify-between gap-3 font-sans text-xs font-semibold text-muted-foreground">
            <span>
              {progress.completed} de {progress.total} módulos
            </span>
            <span>{progress.percent}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full transition-[width] ${track.bar}`}
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 font-sans text-xs font-semibold text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Layers3 className="h-3.5 w-3.5" aria-hidden="true" />
          {course.lessons.length} módulos
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
          {course.minutes} min
        </span>
        <span className="ml-auto text-primary">
          {progress?.enrolled ? "Continuar" : "Ver curso"}
        </span>
      </div>
    </Link>
  );
}
