import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { GraduationCap, RotateCcw, UserRound } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { ACADEMY_COURSES } from "@/lib/academia/catalog";
import {
  adminAssignAcademyCourse,
  adminListAcademyProgress,
  adminResetAcademyProgress,
} from "@/lib/academia/state.functions";

type TutorProgress = Awaited<ReturnType<typeof adminListAcademyProgress>>[number];

function formatDate(value: string | null): string {
  if (!value) return "Sin actividad";
  return new Date(value).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function TutorCard({
  tutorado,
  onAssign,
  onReset,
  busy,
}: {
  tutorado: TutorProgress;
  onAssign: (userId: string, courseId: string) => void;
  onReset: (userId: string) => void;
  busy: boolean;
}) {
  const [courseId, setCourseId] = useState(ACADEMY_COURSES[0]?.id ?? "");

  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 break-words font-serif text-lg text-foreground">
            <UserRound className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            {tutorado.name || "Sin nombre"}
          </h3>
          <p className="break-all font-mono text-xs text-muted-foreground">{tutorado.email}</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            Alta {formatDate(tutorado.joinedAt)} · Última actividad{" "}
            {formatDate(tutorado.lastActivity)}
          </p>
        </div>
        <span
          className={`rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest ${
            tutorado.completedCourses > 0
              ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-300"
              : tutorado.courses.length > 0
                ? "border-gold/30 bg-gold/5 text-gold"
                : "border-line text-muted-foreground"
          }`}
        >
          {tutorado.completedCourses > 0
            ? `${tutorado.completedCourses} curso${tutorado.completedCourses === 1 ? "" : "s"} cerrado${tutorado.completedCourses === 1 ? "" : "s"}`
            : tutorado.courses.length > 0
              ? `${tutorado.courses.length} curso${tutorado.courses.length === 1 ? "" : "s"} en curso`
              : "Sin actividad"}
        </span>
      </div>

      {tutorado.courses.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {tutorado.courses.map((course) => (
            <li key={course.id}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-serif text-base text-foreground">{course.title}</span>
                <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                  {course.completed}/{course.total} · {course.percent}%
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
                <div
                  className={`h-full rounded-full ${course.completedAll ? "bg-emerald-400" : "bg-gold"}`}
                  style={{ width: `${course.percent}%` }}
                />
              </div>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Media {course.averageScore}/100 · Nivel {course.level}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-lg border border-line bg-background p-3 font-serif text-sm text-muted-foreground">
          Todavía no ha abierto ningún curso. Puede inscribirse desde la academia o el tutor puede
          asignarle uno cuando tenga su espacio creado.
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <select
          value={courseId}
          onChange={(event) => setCourseId(event.target.value)}
          disabled={!tutorado.hasState || busy}
          className="min-w-0 flex-1 rounded-md border border-input bg-background px-2.5 py-2 font-serif text-sm text-foreground disabled:opacity-50"
          aria-label={`Curso para ${tutorado.name || tutorado.email}`}
        >
          {ACADEMY_COURSES.map((course) => (
            <option key={course.id} value={course.id}>
              {course.title}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={!tutorado.hasState || busy || !courseId}
          onClick={() => onAssign(tutorado.userId, courseId)}
          className="inline-flex items-center gap-1.5 rounded-md border border-gold/30 bg-gold/5 px-3 py-2 font-mono text-[11px] text-gold disabled:opacity-50"
        >
          <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
          Asignar
        </button>
        <button
          type="button"
          disabled={!tutorado.hasState || busy}
          onClick={() => {
            if (window.confirm(`¿Reiniciar el progreso de ${tutorado.name || tutorado.email}?`)) {
              onReset(tutorado.userId);
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-2 font-mono text-[11px] text-muted-foreground disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reiniciar
        </button>
      </div>
      {!tutorado.hasState ? (
        <p className="mt-2 font-mono text-[10px] text-muted-foreground">
          La asignación se habilita cuando el tutorado entra por primera vez en la academia.
        </p>
      ) : null}
    </article>
  );
}

export function AdminAcademy() {
  const queryClient = useQueryClient();
  const listProgress = useServerFn(adminListAcademyProgress);
  const assignCourse = useServerFn(adminAssignAcademyCourse);
  const resetProgress = useServerFn(adminResetAcademyProgress);
  const [query, setQuery] = useState("");

  const progress = useQuery({
    queryKey: ["admin-academy-progress"],
    queryFn: () => listProgress(),
  });
  const assign = useMutation({
    mutationFn: (data: { user_id: string; course_id: string }) => assignCourse({ data }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-academy-progress"] });
      toast.success("Curso asignado.");
    },
    onError: (error) => toast.error(error.message),
  });
  const reset = useMutation({
    mutationFn: (data: { user_id: string }) => resetProgress({ data }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-academy-progress"] });
      toast.success("Progreso reiniciado.");
    },
    onError: (error) => toast.error(error.message),
  });

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return progress.data ?? [];
    return (progress.data ?? []).filter(
      (item) => item.name.toLowerCase().includes(term) || item.email.toLowerCase().includes(term),
    );
  }, [progress.data, query]);

  if (progress.isLoading)
    return <p className="mt-6 font-serif text-muted-foreground">Cargando tutorados…</p>;
  if (progress.error)
    return <p className="mt-6 font-serif text-destructive">{progress.error.message}</p>;

  const total = progress.data?.length ?? 0;
  const active = progress.data?.filter((item) => item.courses.length > 0).length ?? 0;
  const completed = progress.data?.reduce((sum, item) => sum + item.completedCourses, 0) ?? 0;

  return (
    <div className="mt-6">
      <div className="grid grid-cols-3 gap-2">
        {[
          [total, "tutorados"],
          [active, "con actividad"],
          [completed, "cursos cerrados"],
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

      <label className="mt-5 block font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
        Buscar tutorado
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Nombre o correo"
          className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 font-serif text-base text-foreground outline-none focus:border-gold/50"
        />
      </label>

      <div className="mt-5 space-y-3">
        {filtered.map((tutorado) => (
          <TutorCard
            key={tutorado.userId}
            tutorado={tutorado}
            busy={assign.isPending || reset.isPending}
            onAssign={(userId, courseId) => assign.mutate({ user_id: userId, course_id: courseId })}
            onReset={(userId) => reset.mutate({ user_id: userId })}
          />
        ))}
        {filtered.length === 0 ? (
          <p className="rounded-xl border border-line bg-surface p-5 font-serif text-muted-foreground">
            No hay tutorados que coincidan con la búsqueda.
          </p>
        ) : null}
      </div>
    </div>
  );
}
