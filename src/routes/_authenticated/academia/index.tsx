import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Award, BookOpen, Clock, Database, GraduationCap } from "lucide-react";

import { SiteShell } from "@/components/site-shell";
import { totalLessons } from "@/lib/academia/catalog";
import { formatNumber } from "@/lib/format";
import { useAcademyCatalog } from "@/lib/academia/use-academy-catalog";
import { useRagCorpus } from "@/lib/rag-store";

export const Route = createFileRoute("/_authenticated/academia/")({
  head: () => ({
    meta: [
      { title: "Academia · Lagrange Workspace" },
      {
        name: "description",
        content:
          "Cursos breves de filosofía crítica con lectura, ejercicio y certificado. Aprende a nombrar los mecanismos de poder que atraviesan tu vida.",
      },
      { property: "og:title", content: "Academia · Lagrange Workspace" },
      {
        property: "og:description",
        content: "Una academia online para leer, preguntar y aplicar filosofía crítica.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AcademyCatalog,
});

function AcademyCatalog() {
  const courses = useAcademyCatalog();
  const lessons = totalLessons(courses);
  const corpus = useRagCorpus();

  return (
    <SiteShell>
      <section className="pt-14 text-center sm:pt-20">
        <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/5 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-gold">
          <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
          Academia privada
        </span>
        <h1 className="mt-6 font-serif text-5xl leading-tight text-balance sm:text-6xl">
          Tu academia privada para <span className="text-gold">pensar en público</span>.
        </h1>
        <p className="mx-auto mt-5 max-w-xl font-serif text-xl leading-relaxed text-muted-foreground text-balance">
          Cursos breves, ejercicios concretos y un certificado al final. Sube tus fuentes y cada
          módulo puede fundamentar la mayéutica en pasajes reales. Tu tutor sigue tu progreso y
          acompaña cada recorrido.
        </p>

        <div className="mx-auto mt-8 grid max-w-xl grid-cols-3 gap-2">
          {[
            [courses.length, "cursos"],
            [lessons, "lecciones"],
            ["1", "certificado"],
          ].map(([value, label]) => (
            <div key={label} className="rounded-xl border border-line bg-surface px-3 py-4">
              <p className="font-serif text-3xl text-gold">{value}</p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                {label}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/academia/progreso"
            className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Ver mi progreso
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/sources"
            className="inline-flex items-center justify-center gap-2 rounded-md border border-line px-5 py-3 font-serif text-lg text-foreground transition-colors hover:bg-accent"
          >
            Volver a mis fuentes
          </Link>
        </div>
      </section>

      <section className="mt-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold">Catálogo</p>
            <h2 className="mt-2 font-serif text-3xl text-foreground">Elige un itinerario</h2>
          </div>
          <p className="hidden max-w-xs text-right font-serif text-sm text-muted-foreground sm:block">
            Cada curso tiene tres módulos. Puedes empezar por el eje que más te interese.
          </p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {courses.map((course) => (
            <Link
              key={course.id}
              to="/academia/$courseId"
              params={{ courseId: course.id }}
              className="group flex flex-col rounded-xl border border-line bg-surface p-5 text-left transition-colors hover:border-gold/40"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-gold">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="rounded-full border border-line px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  Nivel {course.level}
                </span>
              </div>
              <h3 className="mt-4 font-serif text-2xl leading-tight text-foreground">
                {course.title}
              </h3>
              <p className="mt-2 flex-1 font-serif text-base leading-relaxed text-muted-foreground">
                {course.description}
              </p>
              <div className="mt-4 flex items-center gap-4 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  {course.lessons.length} módulos
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {course.minutes} min
                </span>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs text-gold">
                Abrir curso
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10 flex flex-col gap-3 rounded-xl border border-gold/25 bg-gold/5 p-4 sm:flex-row sm:items-start">
        <Database className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[11px] uppercase tracking-widest text-gold">
            RAG sobre tus fuentes
          </p>
          <p className="mt-1 font-serif text-sm leading-relaxed text-muted-foreground">
            {corpus.stats.activeDocuments > 0
              ? `${formatNumber(corpus.stats.activeDocuments)} ${
                  corpus.stats.activeDocuments === 1 ? "fuente activa" : "fuentes activas"
                } y ${formatNumber(corpus.stats.chunks)} fragmentos listos. Al abrir un módulo, la app recupera pasajes relacionados y te pide responder sobre ellos.`
              : "Todavía no has subido fuentes. Añade un ensayo, un capítulo o tus notas para que los módulos recuperen pasajes y te pidan responder sobre ellos."}
          </p>
          <Link
            to="/sources"
            className="mt-2 inline-flex items-center gap-1.5 font-mono text-xs text-gold hover:underline"
          >
            {corpus.stats.activeDocuments > 0 ? "Gestionar fuentes" : "Subir la primera fuente"}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="mt-3 flex items-start gap-3 rounded-xl border border-line bg-surface p-4">
        <Award className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
        <p className="font-mono text-[11px] leading-relaxed text-muted-foreground">
          Al completar los tres módulos de un curso obtienes un certificado con tu nombre, la fecha
          y un código de verificación. El progreso se guarda en tu cuenta y se sincroniza entre
          dispositivos.
        </p>
      </section>
    </SiteShell>
  );
}
