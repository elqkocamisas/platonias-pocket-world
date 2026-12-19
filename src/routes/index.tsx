import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  FileText,
  GraduationCap,
  MessageCircle,
  Podcast,
  ShieldCheck,
} from "lucide-react";

import { SiteShell } from "@/components/site-shell";
import { useLlmSession } from "@/lib/llm/hooks";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lagrange Workspace · Fuentes, academia, diálogos y podcast" },
      {
        name: "description",
        content:
          "Un espacio de trabajo para subir tus fuentes, aprender en la academia, conversar con ellas y escuchar tus diálogos resumidos por la IA.",
      },
      { property: "og:title", content: "Lagrange Workspace · Academia" },
      {
        property: "og:description",
        content: "Tus fuentes, tu academia, tus diálogos y tu podcast, en un solo espacio privado.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  {
    Icon: GraduationCap,
    title: "Academia",
    text: "Itinerarios multidisciplinares con lectura, ejercicio y certificado. Tu tutor sigue tu progreso.",
    to: "/academia" as const,
  },
  {
    Icon: FileText,
    title: "Fuentes",
    text: "Sube PDF, texto, Markdown, CSV, HTML o JSON. El corpus se indexa en tu navegador.",
    to: "/sources" as const,
  },
  {
    Icon: MessageCircle,
    title: "Diálogos",
    text: "Conversa con tus fuentes. Cada respuesta cita los pasajes que ha recuperado.",
    to: "/dialogues" as const,
  },
  {
    Icon: Podcast,
    title: "Podcast",
    text: "Convierte tus diálogos guardados en episodios breves resumidos por la IA.",
    to: "/podcast" as const,
  },
] as const;

function Index() {
  const { session, loading } = useLlmSession();
  const authed = Boolean(session);
  const primaryTo = authed ? "/academia" : "/auth";
  const secondaryTo = authed ? "/sources" : "/auth";

  return (
    <SiteShell>
      <section className="flex flex-col items-center pt-16 text-center sm:pt-24">
        <span className="flex h-24 w-24 items-center justify-center rounded-full border border-gold/40 bg-gold/5 font-serif text-4xl text-gold shadow-[0_0_60px_-15px_var(--gold)]">
          λ
        </span>

        <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.25em] text-gold">
          Lagrange Workspace
        </p>
        <h1 className="mt-3 max-w-2xl font-serif text-5xl leading-tight text-balance sm:text-6xl">
          <span className="text-foreground">Tus fuentes. </span>
          <span className="text-gold">Tu academia. Tus diálogos.</span>
        </h1>
        <p className="mt-5 max-w-xl font-serif text-xl leading-relaxed text-muted-foreground text-balance">
          Un espacio de trabajo sencillo para leer, aprender, preguntar y escuchar lo que has
          pensado. Nada más.
        </p>

        <div className="mt-9 flex w-full max-w-sm flex-col gap-3">
          <Link
            to={primaryTo}
            {...(authed ? {} : { search: { redirect: "/academia" } })}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {loading
              ? "Comprobando sesión…"
              : authed
                ? "Abrir mi academia"
                : "Entrar en mi academia"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to={secondaryTo}
            {...(authed ? {} : { search: { redirect: "/sources" } })}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-line px-5 py-3 font-serif text-lg text-foreground transition-colors hover:bg-accent"
          >
            {authed ? "Abrir mis fuentes" : "Crear una cuenta"}
          </Link>
        </div>
      </section>

      <section className="mt-16 grid gap-3 sm:grid-cols-2">
        {FEATURES.map(({ Icon, title, text, to }) => (
          <Link
            key={title}
            to={authed ? to : "/auth"}
            {...(authed ? {} : { search: { redirect: to } })}
            className="rounded-xl border border-line bg-surface p-5 text-left transition-colors hover:border-gold/40"
          >
            <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
            <h2 className="mt-3 font-serif text-2xl text-foreground">{title}</h2>
            <p className="mt-1.5 font-serif text-base leading-relaxed text-muted-foreground">
              {text}
            </p>
          </Link>
        ))}
      </section>

      <section className="mt-12 rounded-xl border border-line bg-surface p-5">
        <h2 className="font-serif text-2xl text-foreground">Cómo funciona</h2>
        <ol className="mt-4 space-y-3">
          {[
            ["Entra", "Crea tu cuenta o inicia sesión. Cada cuenta tiene su propio espacio."],
            ["Sube", "Añade tus textos. Se extraen, fragmentan e indexan en tu navegador."],
            ["Conversa", "Pregunta y recibe diálogo con citas de tus fuentes."],
            ["Escucha", "Resume tus diálogos con IA y conviértelos en episodios de podcast."],
          ].map(([title, text], index) => (
            <li key={title} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-mono text-xs text-gold">
                {index + 1}
              </span>
              <div>
                <h3 className="font-serif text-lg text-foreground">{title}</h3>
                <p className="font-serif text-base leading-snug text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-8 flex items-start gap-3 rounded-xl border border-gold/25 bg-gold/5 p-4">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
        <p className="font-mono text-[11px] leading-relaxed text-gold">
          SaaS con despliegue gestionado: tus diálogos se guardan en tu cuenta, tus fuentes se
          procesan en el navegador y tus resúmenes de podcast viven en este dispositivo. El APK es
          un cliente de este mismo espacio.
        </p>
      </section>
    </SiteShell>
  );
}
