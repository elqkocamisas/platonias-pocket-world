import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  Clock3,
  GraduationCap,
  Play,
  Target,
} from "lucide-react";

import { CourseCard } from "@/components/academy/course-card";
import { SiteShell } from "@/components/site-shell";
import { ACADEMY_CATALOG, ACADEMY_TRACKS, findCourse } from "@/lib/academia/catalog";
import { useLlmSession } from "@/lib/llm/hooks";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lagrange Academia · PAU, cursos y oposiciones" },
      {
        name: "description",
        content: "Cursos, práctica y progreso para PAU, formación continua y oposiciones.",
      },
      { property: "og:title", content: "Lagrange Academia · Aprende con método" },
      {
        property: "og:description",
        content: "Cursos, práctica y progreso para PAU, formación continua y oposiciones.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const TRACK_ICONS = {
  pau: GraduationCap,
  cursos: BookOpenCheck,
  oposiciones: Target,
} as const;

const FEATURED_IDS = ["pau-comentario", "pau-lengua", "oposiciones-metodo"] as const;

function Index() {
  const { session, loading } = useLlmSession();
  const authed = Boolean(session);
  const primaryTo = authed ? "/academia" : "/auth";
  const featured = FEATURED_IDS.map((id) => findCourse(ACADEMY_CATALOG, id)).filter(
    (course) => course !== undefined,
  );

  return (
    <SiteShell>
      <section className="grid gap-10 py-10 sm:py-14 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:gap-16 lg:py-20">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-secondary px-3 py-1.5 font-sans text-[11px] font-bold uppercase tracking-[0.14em] text-secondary-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            PAU · Cursos · Oposiciones
          </div>
          <h1 className="mt-6 max-w-3xl font-serif text-5xl font-medium leading-[0.98] tracking-[-0.035em] text-foreground text-balance sm:text-6xl lg:text-7xl">
            Aprende con método. <span className="text-primary">Sin ruido.</span>
          </h1>
          <p className="mt-6 max-w-xl font-sans text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            Cursos breves, práctica guiada y tu progreso en un solo lugar.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to={primaryTo}
              {...(authed ? {} : { search: { redirect: "/academia" } })}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 font-sans text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {loading
                ? "Preparando tu espacio…"
                : authed
                  ? "Continuar aprendiendo"
                  : "Explorar cursos"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#itinerarios"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-6 py-3 font-sans text-sm font-bold text-foreground transition-colors hover:bg-accent"
            >
              Ver itinerarios
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-3 font-sans text-xs font-semibold text-muted-foreground">
            {["3 itinerarios", `${ACADEMY_CATALOG.length} cursos`, "Progreso guardado"].map(
              (item) => (
                <li key={item} className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-track-cursos" aria-hidden="true" />
                  {item}
                </li>
              ),
            )}
          </ul>
        </div>

        <div className="relative overflow-hidden rounded-3xl bg-hero p-6 text-hero-foreground shadow-paper sm:p-8">
          <div
            className="absolute -right-16 -top-16 h-48 w-48 rounded-full border-[32px] border-primary/30"
            aria-hidden="true"
          />
          <div className="relative">
            <div className="flex items-center justify-between gap-4">
              <p className="font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-hero-foreground/70">
                Una lección tipo
              </p>
              <span className="rounded-full bg-hero-foreground/10 px-3 py-1 font-sans text-[10px] font-bold">
                25 min
              </span>
            </div>
            <h2 className="mt-8 max-w-sm font-serif text-4xl leading-tight text-hero-foreground">
              Lee, responde y corrige.
            </h2>
            <div className="mt-8 rounded-2xl bg-hero-foreground p-5 text-foreground">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-sans text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                    Comentario de texto
                  </p>
                  <p className="mt-1 font-serif text-2xl leading-tight">
                    Comentar un texto y detectar su tesis
                  </p>
                </div>
              </div>
              <ol className="mt-5 space-y-3 border-t border-line pt-4">
                {[
                  ["01", "Lee", "Ideas principales."],
                  ["02", "Responde", "Con tus palabras."],
                  ["03", "Corrige", "Feedback y siguiente paso."],
                ].map(([number, title, text]) => (
                  <li key={number} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                    <span className="pt-0.5 font-mono text-[10px] font-bold text-primary">
                      {number}
                    </span>
                    <div>
                      <p className="font-sans text-sm font-bold">{title}</p>
                      <p className="mt-0.5 font-sans text-xs leading-5 text-muted-foreground">
                        {text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section id="itinerarios" className="scroll-mt-40 py-14 sm:py-16">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="font-sans text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Itinerarios
            </p>
            <h2 className="mt-2 font-serif text-4xl leading-tight text-foreground sm:text-5xl">
              Elige uno y empieza.
            </h2>
          </div>
          <p className="max-w-xs font-sans text-sm leading-6 text-muted-foreground">
            Tres caminos, una misma forma de estudiar.
          </p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {ACADEMY_TRACKS.map((track) => {
            const Icon = TRACK_ICONS[track.id];
            const count = ACADEMY_CATALOG.filter((course) => course.track === track.id).length;
            return (
              <Link
                key={track.id}
                to={primaryTo}
                {...(authed ? {} : { search: { redirect: "/academia" } })}
                className="group rounded-2xl border border-line bg-surface p-6 shadow-paper transition-[border-color,transform] hover:-translate-y-0.5 hover:border-primary/40"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="font-sans text-xs font-bold text-muted-foreground">
                    {count} {count === 1 ? "curso" : "cursos"}
                  </span>
                </div>
                <p className="mt-6 font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
                  {track.label}
                </p>
                <h3 className="mt-2 font-serif text-3xl leading-tight text-foreground">
                  {track.title}
                </h3>
                <p className="mt-3 font-sans text-sm leading-6 text-muted-foreground">
                  {track.description}
                </p>
                <span className="mt-6 inline-flex items-center gap-2 font-sans text-sm font-bold text-primary">
                  Entrar
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section id="cursos" className="scroll-mt-40 pb-4">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-sans text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Empieza por aquí
            </p>
            <h2 className="mt-2 font-serif text-4xl text-foreground sm:text-5xl">
              Cursos destacados
            </h2>
          </div>
          <Link
            to={primaryTo}
            {...(authed ? {} : { search: { redirect: "/academia" } })}
            className="inline-flex items-center gap-2 font-sans text-sm font-bold text-primary hover:underline"
          >
            Ver catálogo <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {featured.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      </section>

      <div className="flex items-center justify-center gap-2 py-10 font-sans text-xs font-semibold text-muted-foreground">
        <Clock3 className="h-4 w-4 text-primary" aria-hidden="true" />
        Una primera lección dura unos 25 minutos.
      </div>
    </SiteShell>
  );
}
