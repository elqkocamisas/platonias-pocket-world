import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  LayoutDashboard,
  LockKeyhole,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";

import { SiteShell } from "@/components/site-shell";
import { useAuth } from "@/lib/auth-context";
import { isMasterEmail } from "@/lib/roles";

export const Route = createFileRoute("/paas")({
  head: () => ({
    meta: [
      { title: "Lagrange PaaS · Cuenta Maestra" },
      {
        name: "description",
        content:
          "Portal de la Cuenta Maestra: gobierno de centros, corpus auditado y distribución de la app y el APK.",
      },
      { property: "og:title", content: "Lagrange PaaS · Cuenta Maestra" },
      {
        property: "og:description",
        content: "Dos recorridos independientes: la app de estudio y la PaaS que la gobierna.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PaasPortal,
});

const APP_ROUTES = [
  ["/", "Inicio"],
  ["/sources", "Biblioteca"],
  ["/aprender", "Aprender"],
  ["/academia", "Academia"],
  ["/account", "Cuenta"],
] as const;

const PAAS_ROUTES = [
  ["/paas", "Portal de entrada"],
  ["/admin?seccion=panel", "Panel global"],
  ["/admin?seccion=corpus", "Corpus y RAG"],
  ["/admin?seccion=distribucion", "Distribución"],
  ["/admin?seccion=observatorio", "Observatorio"],
] as const;

const SOVEREIGNTY = [
  {
    title: "La app no pide Cuenta Maestra",
    detail:
      "Se instala como PWA o APK, crea su propia cuenta de estudio y conserva el corpus en el dispositivo.",
    Icon: Smartphone,
  },
  {
    title: "La PaaS no sustituye la app",
    detail:
      "Es la consola de rectoría: centros, roles, auditoría, corpus y observatorio. No es el recorrido del alumno.",
    Icon: LayoutDashboard,
  },
  {
    title: "El puente es la distribución",
    detail:
      "La Cuenta Maestra publica la app y el APK desde la PaaS. Después la app funciona con autonomía.",
    Icon: Download,
  },
] as const;

const BRIDGE_STEPS = [
  [
    "01",
    "La Cuenta Maestra entra en la PaaS",
    "El portal /paas separa la rectoría del recorrido de estudio.",
  ],
  [
    "02",
    "Prepara el corpus y audita",
    "Centros, fuentes, citas y contenido aprobado viven en la PaaS.",
  ],
  [
    "03",
    "Publica la app y el APK",
    "La sección Distribución abre el instalador, el APK y el enlace público.",
  ],
  [
    "04",
    "El alumno estudia y la PaaS observa",
    "La app mantiene su recorrido; el progreso agregado vuelve al observatorio.",
  ],
] as const;

function PaasPortal() {
  const { session, loading } = useAuth();
  const master = isMasterEmail(session?.user.email);
  const hasSession = Boolean(session);

  return (
    <SiteShell>
      <div className="mx-auto max-w-6xl pt-6 sm:pt-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold">
          Lagrange PaaS · Soberanía
        </p>
        <h1 className="mt-2 max-w-4xl font-serif text-4xl leading-tight text-foreground sm:text-5xl">
          Dos recorridos. Una misma soberanía.
        </h1>
        <p className="mt-4 max-w-3xl font-serif text-lg leading-relaxed text-muted-foreground">
          La app de estudio y la PaaS son productos independientes. La Cuenta Maestra gobierna la
          plataforma y desde ella se publica la app; el alumno instala, entra y estudia sin pasar
          por la consola.
        </p>

        {master ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-gold/10 p-4">
            <p className="flex items-center gap-2 font-sans text-sm font-bold text-gold">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Sesión de Cuenta Maestra detectada.
            </p>
            <Link
              to="/admin"
              search={{ seccion: "panel" }}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Abrir consola PaaS
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : hasSession ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
            <p className="font-sans text-sm text-muted-foreground">
              Tienes una cuenta de estudio activa. La consola requiere acceso de rectoría.
            </p>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 py-2.5 font-sans text-sm font-bold text-foreground transition-colors hover:border-gold/40"
            >
              Volver a la app
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : null}

        <section className="mt-8 grid gap-4 lg:grid-cols-2" aria-label="Elige tu recorrido">
          <article className="flex flex-col rounded-3xl border border-line bg-surface p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/30 bg-gold/10">
                <BookOpen className="h-5 w-5 text-gold" aria-hidden="true" />
              </span>
              <span className="rounded-full border border-line px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Recorrido independiente
              </span>
            </div>
            <p className="mt-5 font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
              App de estudio · PWA y APK
            </p>
            <h2 className="mt-1 font-serif text-3xl leading-tight text-foreground">
              Instala, entra y estudia.
            </h2>
            <p className="mt-2 font-sans text-sm leading-relaxed text-muted-foreground">
              El alumno y el tutor usan su propia cuenta. La biblioteca, el estudio mayéutico, el
              examen y el repaso viven en la app, no en la consola.
            </p>
            <ul className="mt-4 space-y-2 font-sans text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-gold" aria-hidden="true" />
                PWA instalable y APK Android.
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-gold" aria-hidden="true" />
                Cuenta de estudio sin Cuenta Maestra.
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-gold" aria-hidden="true" />
                RAG local con citas y progreso.
              </li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link
                to="/"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Abrir la app
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/instalar"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 py-2.5 font-sans text-sm font-bold text-foreground transition-colors hover:border-gold/40 hover:text-gold"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Instalar o descargar APK
              </Link>
            </div>
          </article>

          <article className="flex flex-col rounded-3xl border border-gold/30 bg-gold/5 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/30 bg-background">
                <ShieldCheck className="h-5 w-5 text-gold" aria-hidden="true" />
              </span>
              <span className="rounded-full border border-gold/30 bg-background px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-gold">
                Rectoría
              </span>
            </div>
            <p className="mt-5 font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
              PaaS · Cuenta Maestra
            </p>
            <h2 className="mt-1 font-serif text-3xl leading-tight text-foreground">
              Gobierna, audita y distribuye.
            </h2>
            <p className="mt-2 font-sans text-sm leading-relaxed text-muted-foreground">
              La Cuenta Maestra es el punto de entrada de la SaaS. Desde la consola se preparan los
              centros, se audita el corpus y se publica la app que después vive por su cuenta.
            </p>
            <ul className="mt-4 space-y-2 font-sans text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-gold" aria-hidden="true" />
                Centros, roles y permisos.
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-gold" aria-hidden="true" />
                Corpus auditado y observatorio.
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-gold" aria-hidden="true" />
                Distribución de la PWA y el APK.
              </li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-2">
              {master ? (
                <Link
                  to="/admin"
                  search={{ seccion: "panel" }}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Entrar a la consola
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  to="/auth"
                  search={{ redirect: "/admin" }}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                  {loading ? "Comprobando sesión…" : "Entrar con Cuenta Maestra"}
                </Link>
              )}
              <Link
                to="/admin"
                search={{ seccion: "distribucion" }}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gold/30 bg-background px-4 py-2.5 font-sans text-sm font-bold text-gold transition-colors hover:bg-gold/10"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Ver distribución
              </Link>
            </div>
            <p className="mt-4 flex items-start gap-2 font-sans text-xs leading-relaxed text-muted-foreground">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
              El botón de distribución abre la consola; si no hay sesión de rectoría, la PaaS pedirá
              acceso.
            </p>
          </article>
        </section>

        <section className="mt-10" aria-labelledby="soberania-title">
          <h2 id="soberania-title" className="font-serif text-2xl text-foreground">
            Frontera de soberanía
          </h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {SOVEREIGNTY.map(({ title, detail, Icon }) => (
              <article key={title} className="rounded-2xl border border-line bg-surface p-4">
                <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
                <h3 className="mt-3 font-serif text-xl leading-tight text-foreground">{title}</h3>
                <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">
                  {detail}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          className="mt-10 rounded-3xl border border-line bg-surface p-5 sm:p-6"
          aria-labelledby="puente-title"
        >
          <p className="font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
            Complementariedad
          </p>
          <h2 id="puente-title" className="mt-1 font-serif text-2xl text-foreground">
            Cómo se encuentran sin mezclarse
          </h2>
          <ol className="mt-4 grid gap-3 md:grid-cols-2">
            {BRIDGE_STEPS.map(([number, title, detail]) => (
              <li
                key={number}
                className="flex gap-3 rounded-xl border border-line bg-background p-3"
              >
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
        </section>

        <section className="mt-8 grid gap-4 md:grid-cols-2" aria-label="Mapa de rutas">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <h2 className="font-serif text-xl text-foreground">Rutas de la app</h2>
            <ul className="mt-3 space-y-1.5 font-sans text-sm text-muted-foreground">
              {APP_ROUTES.map(([to, label]) => (
                <li key={to} className="flex items-center justify-between gap-3">
                  <span>{label}</span>
                  <code className="font-mono text-[11px] text-gold">{to}</code>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-gold/25 bg-gold/5 p-4">
            <h2 className="font-serif text-xl text-foreground">Rutas de la PaaS</h2>
            <ul className="mt-3 space-y-1.5 font-sans text-sm text-muted-foreground">
              {PAAS_ROUTES.map(([to, label]) => (
                <li key={to} className="flex items-center justify-between gap-3">
                  <span>{label}</span>
                  <code className="font-mono text-[11px] text-gold">{to}</code>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </SiteShell>
  );
}
