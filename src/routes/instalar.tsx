import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  KeyRound,
  LayoutDashboard,
  Monitor,
  Share,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";

import { SiteShell } from "@/components/site-shell";
import { APP_RELEASE_URL, WINDOWS_PORTABLE_URL, WINDOWS_RELEASE_URL } from "@/lib/app-distribution";
import { useInstallPrompt } from "@/lib/pwa";

export const Route = createFileRoute("/instalar")({
  head: () => ({
    meta: [
      { title: "Instalar la app · Lagrange Academia" },
      {
        name: "description",
        content:
          "Instala Lagrange Academia en iPhone, Android, Windows o navegador. No necesitas Cuenta Maestra.",
      },
      { property: "og:title", content: "Instalar la app · Lagrange Academia" },
      {
        property: "og:description",
        content: "PWA, APK y app de Windows de la release de estudio, sin Cuenta Maestra.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InstallPage,
});

const STEPS = {
  ios: [
    "Abre esta página en Safari.",
    "Pulsa el botón Compartir.",
    "Elige «Añadir a pantalla de inicio».",
  ],
  android: [
    "Abre esta página en Chrome.",
    "Abre el menú de tres puntos.",
    "Elige «Instalar app» o «Añadir a pantalla de inicio».",
  ],
  other: [
    "Abre esta página en Chrome, Edge o Safari actualizado.",
    "Busca el icono de instalación en la barra de direcciones.",
    "Confirma «Instalar».",
  ],
} as const;

function InstallPage() {
  const { canInstall, installed, platform, install } = useInstallPrompt();
  const steps = STEPS[platform];

  const handleInstall = async () => {
    const outcome = await install();
    if (outcome === "accepted") toast.success("App instalada.");
    else toast.info("Puedes instalarla desde el menú del navegador.");
  };

  return (
    <SiteShell>
      <div className="mx-auto max-w-4xl pt-6 sm:pt-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold">
          Release de estudio
        </p>
        <h1 className="mt-2 max-w-3xl font-serif text-4xl leading-tight text-foreground sm:text-5xl">
          Instala Lagrange Academia en tu dispositivo
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-lg leading-relaxed text-muted-foreground">
          Puedes instalar la app y crear tu cuenta sin Cuenta Maestra. La app, el APK y la versión
          de Windows se publican desde la PaaS de la Cuenta Maestra; este instalador es el acceso
          público al mismo artefacto.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          {installed ? (
            <span className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-gold/30 bg-gold/10 px-5 font-sans text-sm font-bold text-gold">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              App instalada
            </span>
          ) : canInstall ? (
            <button
              type="button"
              onClick={() => void handleInstall()}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-5 font-sans text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Instalar en este dispositivo
            </button>
          ) : null}

          <a
            href={APP_RELEASE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-5 font-sans text-sm font-bold text-foreground transition-colors hover:border-gold/40"
          >
            <Smartphone className="h-4 w-4 text-gold" aria-hidden="true" />
            Descargar APK
          </a>

          <a
            href={WINDOWS_RELEASE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-5 font-sans text-sm font-bold text-foreground transition-colors hover:border-gold/40"
          >
            <Monitor className="h-4 w-4 text-gold" aria-hidden="true" />
            Descargar para Windows
          </a>

          <Link
            to="/"
            className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-line px-5 font-sans text-sm font-bold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            Abrir la app
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <Link
            to="/paas"
            className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-gold/30 bg-gold/5 px-5 font-sans text-sm font-bold text-gold transition-colors hover:bg-gold/10"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Portal PaaS
          </Link>
        </div>

        <section className="mt-10 grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-line bg-surface p-5">
            <Smartphone className="h-5 w-5 text-gold" aria-hidden="true" />
            <h2 className="mt-3 font-serif text-xl text-foreground">iPhone y iPad</h2>
            <p className="mt-1 font-sans text-xs text-muted-foreground">
              Safari · Compartir · Añadir a pantalla de inicio.
            </p>
          </article>
          <article className="rounded-2xl border border-line bg-surface p-5">
            <Download className="h-5 w-5 text-gold" aria-hidden="true" />
            <h2 className="mt-3 font-serif text-xl text-foreground">Android</h2>
            <p className="mt-1 font-sans text-xs text-muted-foreground">
              Chrome · menú · Instalar app. También puedes usar el APK.
            </p>
          </article>
          <article className="rounded-2xl border border-line bg-surface p-5">
            <Monitor className="h-5 w-5 text-gold" aria-hidden="true" />
            <h2 className="mt-3 font-serif text-xl text-foreground">Windows y escritorio</h2>
            <p className="mt-1 font-sans text-xs text-muted-foreground">
              Windows 10/11 · instalador .exe. También PWA en Chrome o Edge.
            </p>
            <a
              href={WINDOWS_PORTABLE_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex font-sans text-xs font-bold text-gold hover:underline"
            >
              Versión portable (.exe)
            </a>
          </article>
        </section>

        <section className="mt-8 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-serif text-2xl text-foreground">
            <Share className="h-5 w-5 text-gold" aria-hidden="true" />
            Instalación en{" "}
            {platform === "ios"
              ? "iPhone o iPad"
              : platform === "android"
                ? "Android"
                : "escritorio"}
          </h2>
          {platform === "other" ? (
            <p className="mt-3 font-sans text-xs text-muted-foreground">
              En Windows 10/11 puedes usar el instalador .exe y evitar el paso de instalar la PWA
              desde el navegador.
            </p>
          ) : null}
          <ol className="mt-4 space-y-3">
            {steps.map((step, index) => (
              <li key={step} className="flex gap-3 font-sans text-sm text-muted-foreground">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-mono text-[11px] font-bold text-gold">
                  {index + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          <article className="rounded-2xl border border-line bg-surface p-5">
            <KeyRound className="h-5 w-5 text-gold" aria-hidden="true" />
            <h2 className="mt-3 font-serif text-xl text-foreground">Cuenta de estudio</h2>
            <p className="mt-1 font-sans text-sm text-muted-foreground">
              Crea tu cuenta con correo o Google. Después elige PAU, cursos u oposiciones y
              inscríbete en un itinerario.
            </p>
          </article>
          <article className="rounded-2xl border border-line bg-surface p-5">
            <ShieldCheck className="h-5 w-5 text-gold" aria-hidden="true" />
            <h2 className="mt-3 font-serif text-xl text-foreground">Sin Cuenta Maestra</h2>
            <p className="mt-1 font-sans text-sm text-muted-foreground">
              La instalación y el registro son públicos. La Cuenta Maestra queda reservada a la
              administración de la plataforma.
            </p>
          </article>
          <article className="rounded-2xl border border-gold/25 bg-gold/5 p-5">
            <LayoutDashboard className="h-5 w-5 text-gold" aria-hidden="true" />
            <h2 className="mt-3 font-serif text-xl text-foreground">La app nace en la PaaS</h2>
            <p className="mt-1 font-sans text-sm text-muted-foreground">
              La Cuenta Maestra publica la PWA, el APK y la app de Windows desde la consola de
              distribución.
            </p>
            <Link
              to="/paas"
              className="mt-3 inline-flex min-h-11 items-center gap-1.5 font-sans text-xs font-bold text-gold hover:underline"
            >
              Entrar al portal PaaS
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </article>
        </section>
      </div>
    </SiteShell>
  );
}
