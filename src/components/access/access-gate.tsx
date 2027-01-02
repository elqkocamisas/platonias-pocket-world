import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  BookOpenCheck,
  Download,
  GraduationCap,
  Loader2,
  LogOut,
  ShieldCheck,
  Target,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { getAccount } from "@/lib/account.functions";
import { ACADEMY_TRACKS } from "@/lib/academia/catalog";
import { hasEnrollments } from "@/lib/academia/progress";
import type { AcademyCourse, AcademyTrack } from "@/lib/academia/types";
import { useAcademy } from "@/lib/academia/use-academy";
import { useAcademyCatalog } from "@/lib/academia/use-academy-catalog";
import { useAuth } from "@/lib/auth-context";
import { accessStage } from "@/lib/access-stage";
import { usePlatform } from "@/lib/platform/use-platform";
import { resolveAppRole } from "@/lib/roles";

const TRACK_ICONS: Record<AcademyTrack, LucideIcon> = {
  pau: GraduationCap,
  cursos: BookOpenCheck,
  oposiciones: Target,
};

function GateFrame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2.5 focus:font-sans focus:text-sm focus:font-bold focus:text-primary-foreground"
      >
        Saltar al contenido
      </a>
      <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex items-center gap-3">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary font-serif text-2xl leading-none text-primary-foreground"
            aria-hidden="true"
          >
            λ
          </span>
          <span className="min-w-0">
            <span className="block font-serif text-[26px] font-semibold leading-none tracking-[-0.02em] text-foreground">
              lagrange
            </span>
            <span className="mt-1 block font-sans text-[10px] font-bold uppercase tracking-[0.22em] text-gold">
              App de estudio
            </span>
          </span>
        </header>

        <main id="contenido" className="flex flex-1 items-start py-10 lg:items-center">
          <div className="w-full">{children}</div>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 font-sans text-[11px] text-muted-foreground">
          <span>Lagrange Academia</span>
          <span className="flex flex-wrap gap-x-4 gap-y-1">
            <Link to="/instalar" className="hover:text-primary">
              Instalar app
            </Link>
            <Link to="/privacidad" className="hover:text-primary">
              Privacidad
            </Link>
            <Link to="/terminos" className="hover:text-primary">
              Términos
            </Link>
          </span>
        </footer>
      </div>
    </div>
  );
}

function GateLoading({ label }: { label: string }) {
  return (
    <GateFrame>
      <div role="status" aria-live="polite" className="mx-auto max-w-md text-center">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-gold" aria-hidden="true" />
        <p className="mt-4 font-serif text-2xl text-foreground">{label}</p>
        <p className="mt-2 font-sans text-sm text-muted-foreground">
          Estamos preparando tu cuenta y tu itinerario.
        </p>
      </div>
    </GateFrame>
  );
}

function GuestGate() {
  return (
    <GateFrame>
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <section>
          <p className="font-sans text-[10px] font-bold uppercase tracking-[0.22em] text-gold">
            Cuenta y posibilidad
          </p>
          <h1 className="mt-3 max-w-xl font-serif text-4xl leading-tight text-foreground sm:text-5xl">
            Primero tu cuenta. Después, tu itinerario.
          </h1>
          <p className="mt-4 max-w-xl font-sans text-sm leading-relaxed text-muted-foreground">
            El flujo de la app se abre cuando has creado una cuenta y elegido una posibilidad de
            estudio. Así tu academia, tus fuentes y tu progreso quedan unidos desde el primer día.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/auth"
              search={{ redirect: "/", modo: "signup" }}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-3 font-sans text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Crear cuenta
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/auth"
              search={{ redirect: "/" }}
              className="inline-flex min-h-11 items-center rounded-xl border border-line bg-surface px-5 py-3 font-sans text-sm font-bold text-foreground transition-colors hover:border-gold/40 hover:text-gold"
            >
              Ya tengo cuenta
            </Link>
            <Link
              to="/instalar"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-5 py-3 font-sans text-sm font-bold text-muted-foreground transition-colors hover:border-gold/40 hover:text-gold"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Instalar sin cuenta
            </Link>
            <Link
              to="/paas"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gold/30 bg-gold/5 px-5 py-3 font-sans text-sm font-bold text-gold transition-colors hover:bg-gold/10"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Cuenta Maestra · PaaS
            </Link>
          </div>
        </section>

        <section
          aria-labelledby="pasos-title"
          className="rounded-2xl border border-line bg-surface p-5"
        >
          <h2 id="pasos-title" className="font-serif text-2xl text-foreground">
            Cómo se abre la app
          </h2>
          <ol className="mt-4 space-y-4">
            {[
              ["01", "Crea tu cuenta", "Con Google o con correo electrónico."],
              ["02", "Elige una posibilidad", "PAU, cursos o oposiciones."],
              ["03", "Entra a tu academia", "Biblioteca, estudio, repaso y progreso."],
            ].map(([number, title, detail]) => (
              <li key={number} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-mono text-[10px] font-bold text-gold">
                  {number}
                </span>
                <span className="min-w-0">
                  <span className="block font-sans text-sm font-bold text-foreground">{title}</span>
                  <span className="mt-0.5 block font-sans text-xs leading-relaxed text-muted-foreground">
                    {detail}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-5 flex items-start gap-2 rounded-xl border border-gold/20 bg-gold/5 p-3 font-sans text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            La Cuenta Maestra entra por el portal PaaS, no por este recorrido. La app se instala y
            se usa con una cuenta de estudio; los roles de administración o tutoría pueden entrar
            directamente.
          </p>
        </section>
      </div>
    </GateFrame>
  );
}

function EnrollmentGate({
  courses,
  enroll,
  email,
}: {
  courses: readonly AcademyCourse[];
  enroll: (courseId: string) => unknown;
  email: string | null;
}) {
  const navigate = useNavigate();
  const [track, setTrack] = useState<AcademyTrack | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const selectedTrack = track ? ACADEMY_TRACKS.find((item) => item.id === track) : undefined;
  const trackCourses = track ? courses.filter((course) => course.track === track) : [];

  const start = (courseId: string) => {
    enroll(courseId);
    void navigate({ to: "/academia/$courseId", params: { courseId } });
  };

  const signOut = async () => {
    setSigningOut(true);
    const { error } = await supabase.auth.signOut();
    setSigningOut(false);
    if (error) {
      toast.error("No se pudo cerrar la sesión. Inténtalo de nuevo.");
      return;
    }
    void navigate({ to: "/auth", search: { redirect: "/" }, replace: true });
  };

  return (
    <GateFrame>
      <section aria-labelledby="posibilidad-title">
        <p className="font-sans text-[10px] font-bold uppercase tracking-[0.22em] text-gold">
          Un último paso
        </p>
        <h1
          id="posibilidad-title"
          className="mt-3 font-serif text-4xl leading-tight text-foreground"
        >
          Elige tu posibilidad
        </h1>
        <p className="mt-3 max-w-2xl font-sans text-sm leading-relaxed text-muted-foreground">
          {email ? (
            <>
              Tu cuenta <strong className="font-semibold text-foreground">{email}</strong> ya está
              creada.
            </>
          ) : (
            "Tu cuenta ya está creada."
          )}{" "}
          Elige un itinerario para abrir la academia; después podrás cambiar de curso o añadir
          otros.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {ACADEMY_TRACKS.map((item) => {
            const Icon = TRACK_ICONS[item.id];
            const active = track === item.id;
            const count = courses.filter((course) => course.track === item.id).length;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTrack(item.id)}
                aria-pressed={active}
                className={`flex min-h-44 flex-col items-start rounded-2xl border p-4 text-left transition-colors ${
                  active
                    ? "border-gold bg-gold/10"
                    : "border-line bg-surface hover:border-gold/40 hover:bg-accent/40"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${active ? "text-gold" : "text-muted-foreground"}`}
                  aria-hidden="true"
                />
                <span className="mt-4 font-sans text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  {item.label}
                </span>
                <span className="mt-1 font-serif text-xl leading-tight text-foreground">
                  {item.title}
                </span>
                <span className="mt-2 font-sans text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </span>
                <span className="mt-auto pt-3 font-mono text-[10px] uppercase tracking-widest text-gold">
                  {count} {count === 1 ? "curso" : "cursos"}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {selectedTrack ? (
        <section aria-labelledby="cursos-title" className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-sans text-[10px] font-bold uppercase tracking-[0.18em] text-gold">
                {selectedTrack.label}
              </p>
              <h2 id="cursos-title" className="mt-1 font-serif text-2xl text-foreground">
                {selectedTrack.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setTrack(null)}
              className="min-h-11 rounded-xl border border-line px-4 py-2.5 font-sans text-xs font-bold text-muted-foreground transition-colors hover:text-foreground"
            >
              Cambiar itinerario
            </button>
          </div>

          <ul className="mt-3 max-h-80 divide-y divide-line overflow-y-auto rounded-xl border border-line bg-surface">
            {trackCourses.map((course, index) => (
              <li key={course.id}>
                <button
                  type="button"
                  onClick={() => start(course.id)}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-accent/60"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line font-mono text-[11px] text-gold">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-serif text-lg leading-tight text-foreground">
                      {course.title}
                    </span>
                    <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                      {course.level} · {course.minutes} min · {course.lessons.length} módulos
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-sans text-xs font-bold text-primary">
                    Inscribirme
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {trackCourses.length === 0 ? (
            <p className="mt-3 rounded-xl border border-line bg-surface p-4 font-sans text-sm text-muted-foreground">
              Este itinerario todavía no tiene cursos disponibles. Elige otro para continuar.
            </p>
          ) : null}
        </section>
      ) : (
        <p className="mt-6 font-sans text-xs text-muted-foreground">
          Selecciona una posibilidad para ver sus cursos.
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="font-sans text-xs text-muted-foreground">{email ?? "Sesión iniciada"}</p>
        <button
          type="button"
          onClick={() => void signOut()}
          disabled={signingOut}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 py-2.5 font-sans text-xs font-bold text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {signingOut ? "Saliendo…" : "Cerrar sesión"}
        </button>
      </div>
    </GateFrame>
  );
}

function SignedInGate({ children, email }: { children: ReactNode; email: string | null }) {
  const { session } = useAuth();
  const platform = usePlatform();
  const academy = useAcademy();
  const fetchAccount = useServerFn(getAccount);
  const needsAccountFallback = !platform.loading && !platform.ready;
  const account = useQuery({
    queryKey: ["account"],
    queryFn: () => fetchAccount(),
    enabled: Boolean(session) && needsAccountFallback,
    staleTime: 60_000,
  });
  const isAdmin = platform.isAdmin || account.data?.isAdmin === true;
  const role = resolveAppRole({
    email,
    isAdmin,
    platformRole: platform.role,
    hasSession: true,
  });
  const stage = accessStage({
    authLoading: false,
    hasSession: true,
    platformLoading: platform.loading || (needsAccountFallback && account.isLoading),
    canBypassEnrollment: role === "master" || role === "admin" || role === "tutor",
    academyReady: academy.ready,
    hasEnrollment: hasEnrollments(academy.state),
  });

  if (stage === "loading") {
    return (
      <GateLoading
        label={platform.loading ? "Comprobando tu acceso…" : "Preparando tu academia…"}
      />
    );
  }
  if (stage === "enroll") {
    return <EnrollmentGateWithCatalog enroll={academy.enroll} email={email} />;
  }
  return <>{children}</>;
}

function EnrollmentGateWithCatalog({
  enroll,
  email,
}: {
  enroll: (courseId: string) => unknown;
  email: string | null;
}) {
  const courses = useAcademyCatalog();
  return <EnrollmentGate courses={courses} enroll={enroll} email={email} />;
}

export function AccessGate({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();

  if (loading) return <GateLoading label="Comprobando tu sesión…" />;
  if (!session) return <GuestGate />;
  return <SignedInGate email={session.user.email ?? null}>{children}</SignedInGate>;
}
