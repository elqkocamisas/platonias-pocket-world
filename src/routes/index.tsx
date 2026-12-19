import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  Clock3,
  FileText,
  GraduationCap,
  Headphones,
  LibraryBig,
  MessagesSquare,
  Play,
  Repeat2,
  ShieldCheck,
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
        content:
          "Prepara la PAU, aprende con cursos prácticos y organiza tus oposiciones con lecciones, tutor, biblioteca y seguimiento.",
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
      <section className="grid gap-10 py-10 sm:py-16 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:gap-16 lg:py-20">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-secondary px-3 py-1.5 font-sans text-[11px] font-bold uppercase tracking-[0.14em] text-secondary-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            Tu academia, a tu ritmo
          </div>
          <h1 className="mt-6 max-w-3xl font-serif text-5xl font-medium leading-[0.98] tracking-[-0.035em] text-foreground text-balance sm:text-6xl lg:text-7xl">
            Aprende con método. <span className="text-primary">Aprueba con confianza.</span>
          </h1>
          <p className="mt-6 max-w-xl font-sans text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            Prepara la PAU, impulsa tu formación o organiza tu oposición con itinerarios claros,
            práctica guiada y un seguimiento que te ayuda a seguir avanzando.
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
              Encontrar mi itinerario
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-3 font-sans text-xs font-semibold text-muted-foreground">
            {["Sin horarios rígidos", "Progreso guardado", "Tus fuentes, privadas"].map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-track-cursos" aria-hidden="true" />
                {item}
              </li>
            ))}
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
                Una sesión de Lagrange
              </p>
              <span className="rounded-full bg-hero-foreground/10 px-3 py-1 font-sans text-[10px] font-bold">
                30 min
              </span>
            </div>
            <h2 className="mt-8 max-w-sm font-serif text-4xl leading-tight text-hero-foreground">
              Hoy vas a entenderlo, no solo a memorizarlo.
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
                  ["01", "Lee con una guía", "Comprende las ideas esenciales."],
                  ["02", "Ponlo en práctica", "Responde con tus propias palabras."],
                  ["03", "Recibe orientación", "Descubre qué mejorar y sigue."],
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

      <section className="grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-surface px-2 py-5 text-center shadow-paper sm:px-6">
        <div className="px-2">
          <p className="font-serif text-3xl text-primary sm:text-4xl">3</p>
          <p className="mt-1 font-sans text-[10px] font-bold uppercase tracking-wider text-muted-foreground sm:text-xs">
            Itinerarios
          </p>
        </div>
        <div className="px-2">
          <p className="font-serif text-3xl text-primary sm:text-4xl">{ACADEMY_CATALOG.length}</p>
          <p className="mt-1 font-sans text-[10px] font-bold uppercase tracking-wider text-muted-foreground sm:text-xs">
            Cursos abiertos
          </p>
        </div>
        <div className="px-2">
          <p className="font-serif text-3xl text-primary sm:text-4xl">24/7</p>
          <p className="mt-1 font-sans text-[10px] font-bold uppercase tracking-wider text-muted-foreground sm:text-xs">
            A tu ritmo
          </p>
        </div>
      </section>

      <section id="itinerarios" className="scroll-mt-24 py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="font-sans text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Elige tu objetivo
          </p>
          <h2 className="mt-3 font-serif text-4xl leading-tight text-foreground sm:text-5xl">
            Un recorrido claro para cada meta.
          </h2>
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
                  Ver itinerario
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

      <section className="py-4 sm:py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-sans text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Empieza por aquí
            </p>
            <h2 className="mt-3 font-serif text-4xl text-foreground sm:text-5xl">
              Cursos destacados
            </h2>
          </div>
          <Link
            to={primaryTo}
            {...(authed ? {} : { search: { redirect: "/academia" } })}
            className="inline-flex items-center gap-2 font-sans text-sm font-bold text-primary hover:underline"
          >
            Ver todo el catálogo <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {featured.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <p className="font-sans text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Todo conectado
            </p>
            <h2 className="mt-3 font-serif text-4xl leading-tight text-foreground sm:text-5xl">
              Estudiar ya no es saltar entre diez herramientas.
            </h2>
            <p className="mt-5 font-sans text-base leading-7 text-muted-foreground">
              Tus materiales alimentan las lecciones y el tutor. Tu actividad queda reunida en tu
              espacio personal para que puedas retomarla donde la dejaste.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                Icon: LibraryBig,
                title: "Tu biblioteca",
                text: "Sube apuntes y temarios. Se organizan en tu dispositivo y quedan listos para estudiar.",
                to: "/sources" as const,
              },
              {
                Icon: MessagesSquare,
                title: "Tutor con fuentes",
                text: "Pregunta sobre tus materiales y recibe preguntas que te hacen pensar, con citas.",
                to: "/dialogues" as const,
              },
              {
                Icon: Repeat2,
                title: "Repaso inteligente",
                text: "Practica conceptos y vuelve sobre lo que necesita otra vuelta.",
                to: "/study" as const,
              },
              {
                Icon: Headphones,
                title: "Repaso en audio",
                text: "Convierte tus diálogos en episodios para volver a ellos cuando quieras.",
                to: "/podcast" as const,
              },
            ].map(({ Icon, title, text, to }) => (
              <Link
                key={title}
                to={to}
                className="rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-primary/40"
              >
                <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                <h3 className="mt-4 font-sans text-base font-bold text-foreground">{title}</h3>
                <p className="mt-2 font-sans text-sm leading-6 text-muted-foreground">{text}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mb-4 grid overflow-hidden rounded-3xl bg-secondary lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="p-7 sm:p-10">
          <ShieldCheck className="h-7 w-7 text-primary" aria-hidden="true" />
          <h2 className="mt-5 max-w-2xl font-serif text-4xl leading-tight text-foreground sm:text-5xl">
            Tu siguiente paso puede ser pequeño. Empieza hoy.
          </h2>
          <p className="mt-4 max-w-xl font-sans text-sm leading-6 text-muted-foreground">
            Crea tu espacio, elige un curso y completa la primera lección. Nosotros guardamos el
            recorrido para que tú te concentres en aprender.
          </p>
          <Link
            to={primaryTo}
            {...(authed ? {} : { search: { redirect: "/academia" } })}
            className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 font-sans text-sm font-bold text-primary-foreground hover:bg-primary/90"
          >
            {authed ? "Volver a mi academia" : "Crear mi espacio gratuito"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="hidden h-full min-w-64 items-center justify-center border-l border-primary/10 p-10 lg:flex">
          <div className="text-center">
            <Clock3 className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
            <p className="mt-4 font-serif text-5xl text-primary">25 min</p>
            <p className="mt-2 font-sans text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Una primera lección
            </p>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
