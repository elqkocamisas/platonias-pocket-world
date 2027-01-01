import { createFileRoute, Link } from "@tanstack/react-router";
import { Award, Printer } from "lucide-react";

import { AcademyShell } from "@/components/academy/academy-shell";
import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
import { findCourse } from "@/lib/academia/catalog";
import { certificateCode, courseProgress } from "@/lib/academia/progress";
import { useAcademy } from "@/lib/academia/use-academy";
import { useAcademyCatalog } from "@/lib/academia/use-academy-catalog";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/_authenticated/academia/certificado/$courseId")({
  head: () => ({
    meta: [
      { title: "Certificado · Academia multidisciplinar" },
      {
        name: "description",
        content: "Certificado de finalización de la Academia multidisciplinar.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CertificatePage,
});

function CertificatePage() {
  const { courseId } = Route.useParams();
  const courses = useAcademyCatalog();
  const course = findCourse(courses, courseId);
  const { session } = useAuth();
  const { state, ready } = useAcademy();

  if (!course || !ready) {
    return (
      <AcademyShell backTo="/academia/progreso" backLabel="Progreso">
        <p className="pt-20 text-center font-mono text-xs uppercase tracking-widest text-muted-foreground">
          {course ? "Cargando tu certificado…" : "Curso no encontrado."}
        </p>
      </AcademyShell>
    );
  }

  const progress = courseProgress(course, state);
  const enrollment = state.enrollments[course.id];
  if (!progress.completedAll || !enrollment || !session) {
    return (
      <AcademyShell backTo="/academia/progreso" backLabel="Progreso">
        <section className="pt-16 text-center">
          <Award className="mx-auto h-10 w-10 text-gold" aria-hidden="true" />
          <h1 className="mt-4 font-serif text-4xl text-foreground">Certificado pendiente</h1>
          <p className="mx-auto mt-3 max-w-lg font-serif text-lg text-muted-foreground">
            Completa los {course.lessons.length} módulos de {course.title} para obtener tu
            certificado.
          </p>
          <Link
            to="/academia/$courseId"
            params={{ courseId: course.id }}
            className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground"
          >
            Volver al curso
          </Link>
        </section>
      </AcademyShell>
    );
  }

  const completedAt = Object.values(enrollment.lessons)
    .map((result) => result.completedAt)
    .sort()
    .at(-1);
  const date = new Date(completedAt ?? Date.now()).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const name =
    (session.user.user_metadata?.["display_name"] as string | undefined)?.trim() ||
    session.user.email?.split("@")[0] ||
    "Estudiante";
  const code = certificateCode(course.id, session.user.id);

  return (
    <AcademyShell backTo="/academia/progreso" backLabel="Progreso">
      <section className="pt-6 sm:pt-10">
        <div className="print:hidden">
          <Breadcrumbs
            items={[
              { label: "Inicio", to: "/" },
              { label: "Academia", to: "/academia" },
              { label: "Progreso", to: "/academia/progreso" },
              { label: "Certificado" },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            to="/academia/progreso"
            className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold hover:underline"
          >
            ← Progreso
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-2 font-mono text-xs text-foreground hover:bg-accent"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Imprimir
          </button>
        </div>

        <article className="mt-6 overflow-hidden rounded-2xl border border-gold/30 bg-surface p-8 text-center shadow-[0_0_80px_-30px_var(--gold)] sm:p-12">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-gold">
            <Award className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.3em] text-gold">
            Academia multidisciplinar
          </p>
          <h1 className="mt-4 font-serif text-3xl leading-tight text-foreground sm:text-4xl">
            Certificado de finalización
          </h1>
          <p className="mt-6 font-serif text-lg text-muted-foreground">Se certifica que</p>
          <p className="mt-2 font-serif text-4xl text-gold">{name}</p>
          <p className="mt-4 font-serif text-lg leading-relaxed text-muted-foreground">
            ha completado el curso
          </p>
          <p className="mt-2 font-serif text-3xl leading-tight text-foreground">{course.title}</p>
          <p className="mx-auto mt-4 max-w-lg font-serif text-base leading-relaxed text-muted-foreground">
            con una puntuación media de {progress.averageScore}/100 y {progress.completed} módulos
            cerrados.
          </p>

          <div className="mx-auto mt-8 grid max-w-md grid-cols-2 gap-3 border-t border-line pt-6 text-left">
            <div>
              <p className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
                Fecha
              </p>
              <p className="mt-1 font-serif text-base text-foreground">{date}</p>
            </div>
            <div>
              <p className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
                Código
              </p>
              <p className="mt-1 font-mono text-xs text-gold">{code}</p>
            </div>
          </div>
          <p className="mt-8 font-mono text-[9px] leading-relaxed text-muted-foreground">
            Certificado emitido por Lagrange Workspace. Verificable con el código y la cuenta que lo
            emitió.
          </p>
        </article>

        <div className="mt-8 flex flex-wrap justify-center gap-3 print:hidden">
          <Link
            to="/academia"
            className="inline-flex items-center gap-2 rounded-md border border-line px-5 py-3 font-serif text-lg text-foreground hover:bg-accent"
          >
            Explorar más cursos
          </Link>
          <Link
            to="/academia/$courseId"
            params={{ courseId: course.id }}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground"
          >
            Volver al curso
          </Link>
        </div>
      </section>
    </AcademyShell>
  );
}
