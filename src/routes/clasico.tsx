import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  FileText,
  GraduationCap,
  Lightbulb,
  MessageCircle,
  Podcast,
  Sparkles,
  User,
} from "lucide-react";
import { useState } from "react";

import { SiteShell } from "@/components/site-shell";
import { SourceUploader } from "@/components/source-uploader";
import { formatNumber } from "@/lib/format";
import { BANCO_PREGUNTAS, EJES, DISCIPLINAS, pick, type Pregunta } from "@/lib/lagrange";
import { composeCriticalDialogue, retrieve, type RagCitation } from "@/lib/rag";
import { useCorpusEnabled, useRagCorpus } from "@/lib/rag-store";

export const Route = createFileRoute("/clasico")({
  head: () => ({
    meta: [
      { title: "PWA clásica · Sistema Lagrange" },
      {
        name: "description",
        content:
          "Un espejo crítico para examinar las contradicciones que sostienen estructuras de poder y control. «Si el resultado no incomoda, se descarta.»",
      },
      { property: "og:title", content: "PWA clásica · Sistema Lagrange" },
      {
        property: "og:description",
        content:
          "Un espejo crítico para examinar las contradicciones que sostienen estructuras de poder y control.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Clasico,
});

function Interlocutor() {
  const corpus = useRagCorpus();
  const [usarFuentes, setUsarFuentes] = useCorpusEnabled();
  const [pregunta, setPregunta] = useState<Pregunta>(
    () => BANCO_PREGUNTAS[0] ?? pick(BANCO_PREGUNTAS),
  );
  const [contexto, setContexto] = useState("");
  const [contextualizada, setContextualizada] = useState<{
    texto: string;
    citas: RagCitation[];
  } | null>(null);

  const delBanco = () => {
    setContextualizada(null);
    setPregunta((actual) => pick(BANCO_PREGUNTAS, actual));
  };

  const contextualizar = () => {
    const texto = contexto.trim();
    if (!texto) return;

    const disciplina = DISCIPLINAS[0];
    const hits =
      usarFuentes && corpus.stats.activeDocuments > 0
        ? retrieve(corpus.index, texto, { limit: 3 })
        : [];
    const result =
      hits.length > 0 && disciplina
        ? composeCriticalDialogue(texto, disciplina, hits, 0)
        : {
            texto: `¿A quién beneficia que digas «${texto}» y qué te evita mirar esa frase?`,
            citas: [] as RagCitation[],
          };

    setContextualizada({
      texto: result.texto,
      citas: result.citas,
    });
  };

  return (
    <section className="mt-16">
      <div className="text-center">
        <h2 className="font-serif text-3xl text-foreground">El sistema</h2>
        <p className="mt-2 font-serif text-lg italic text-muted-foreground">
          No busques respuestas. Encuentra las preguntas correctas.
        </p>
      </div>

      <div className="mt-6 rounded-xl border border-line bg-surface p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[11px] uppercase tracking-widest text-gold">
            {pregunta.eje}
          </span>
          <span className="font-mono text-[11px] text-muted-foreground">
            Nivel {pregunta.nivel}
          </span>
        </div>

        <p className="mt-3 font-serif text-xl leading-snug text-foreground">
          “{contextualizada?.texto ?? pregunta.texto}”
        </p>

        {contextualizada && contextualizada.citas.length > 0 ? (
          <details className="mt-3 rounded-md border border-gold/20 bg-background p-3">
            <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-widest text-gold">
              Fundamento · {contextualizada.citas.length} pasajes recuperados
            </summary>
            <ul className="mt-2 space-y-2">
              {contextualizada.citas.map((cita, index) => (
                <li key={`${cita.docId}-${index}`}>
                  <p className="font-mono text-[10px] text-gold">{cita.docName}</p>
                  <p className="mt-0.5 font-serif text-sm italic leading-snug text-muted-foreground">
                    “{cita.quote}”
                  </p>
                </li>
              ))}
            </ul>
          </details>
        ) : null}

        <div className="mt-4">
          <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
            <span>Tensión</span>
            <span>{pregunta.tension}%</span>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-accent">
            <div
              className="h-full rounded-full bg-gold transition-all duration-500"
              style={{ width: `${pregunta.tension}%` }}
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={delBanco}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 font-mono text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Del banco
          </button>
          <Link
            to="/lab"
            className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-2 font-mono text-xs text-foreground transition-colors hover:bg-accent"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Abrir en el Laboratorio
          </Link>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            value={contexto}
            onChange={(event) => setContexto(event.target.value)}
            placeholder="Escribe una situación concreta"
            aria-label="Contexto para la pregunta"
            className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 font-serif text-base text-foreground outline-none placeholder:text-muted-foreground focus:border-gold/50"
          />
          <button
            type="button"
            onClick={contextualizar}
            className="rounded-md border border-gold/30 px-3 py-2 font-mono text-xs text-gold transition-colors hover:bg-gold/10"
          >
            Contextualizar
          </button>
        </div>

        {!corpus.loading && corpus.stats.documents === 0 ? (
          <div className="mt-4 border-t border-line pt-4">
            <p className="font-serif text-base leading-snug text-muted-foreground">
              Sube un ensayo, un capítulo o tus notas. La próxima pregunta se formulará sobre sus
              pasajes, no sobre el vacío.
            </p>
            <div className="mt-3">
              <SourceUploader corpus={corpus} compact />
            </div>
          </div>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 font-mono text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            {corpus.loading
              ? "Cargando corpus…"
              : corpus.stats.activeDocuments === 0
                ? "Sin fuentes: el sistema pregunta en abstracto"
                : usarFuentes
                  ? `${formatNumber(corpus.stats.activeDocuments)} ${
                      corpus.stats.activeDocuments === 1 ? "fuente" : "fuentes"
                    } · ${formatNumber(corpus.stats.chunks)} fragmentos`
                  : "Fundamentación desactivada"}
          </span>
          <div className="flex items-center gap-3">
            {corpus.stats.activeDocuments > 0 ? (
              <button
                type="button"
                role="switch"
                aria-checked={usarFuentes}
                onClick={() => {
                  setUsarFuentes(!usarFuentes);
                  setContextualizada(null);
                }}
                title="Alternar el diálogo fundamentado en tus fuentes"
                className="inline-flex items-center gap-1.5 text-gold transition-colors hover:text-gold/80"
              >
                <span
                  className={`relative inline-block h-4 w-7 shrink-0 rounded-full transition-colors ${
                    usarFuentes ? "bg-gold/40" : "bg-accent"
                  }`}
                  aria-hidden="true"
                >
                  <span
                    className={`absolute left-0.5 top-0.5 h-3 w-3 rounded-full transition-transform ${
                      usarFuentes ? "translate-x-3 bg-gold" : "translate-x-0 bg-muted-foreground"
                    }`}
                  />
                </span>
                {usarFuentes ? "Con fuentes" : "En abstracto"}
              </button>
            ) : null}
            <Link to="/sources" className="text-gold hover:underline">
              {corpus.stats.activeDocuments > 0 ? "Gestionar fuentes" : "Ver todas las fuentes"}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function Clasico() {
  return (
    <SiteShell>
      <section className="flex flex-col items-center pt-16 text-center sm:pt-24">
        <span className="flex h-24 w-24 items-center justify-center rounded-full border border-gold/40 bg-gold/5 font-serif text-4xl text-gold shadow-[0_0_60px_-15px_var(--gold)]">
          λ
        </span>

        <h1 className="mt-8 font-serif text-5xl leading-tight text-balance sm:text-6xl">
          <span className="text-foreground">Sistema </span>
          <span className="text-gold">Lagrange</span>
        </h1>

        <p className="mt-5 max-w-xl font-serif text-xl leading-relaxed text-muted-foreground text-balance">
          Un espacio multidisciplinar para examinar evidencias, intereses y consecuencias.
        </p>

        <p className="mt-4 font-serif text-base italic text-muted-foreground">
          “Si el resultado no aporta criterio, se descarta.”
        </p>

        <div className="mt-9 flex w-full max-w-sm flex-col gap-3">
          <Link
            to="/map"
            className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 font-serif text-lg text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Explorar el Mapa
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/lab"
            className="inline-flex items-center justify-center gap-2 rounded-md border border-line px-5 py-3 font-serif text-lg text-foreground transition-colors hover:bg-accent"
          >
            Entrar al Laboratorio
          </Link>
        </div>
      </section>

      <section className="mt-12 rounded-xl border border-gold/25 bg-gold/5 p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-gold">
              Espacio de trabajo
            </p>
            <h2 className="mt-1 font-serif text-2xl text-foreground">Tu espacio de trabajo</h2>
          </div>
          <Link to="/" className="font-mono text-xs text-gold hover:underline">
            Volver al inicio
          </Link>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {[
            {
              to: "/sources" as const,
              title: "Fuentes",
              text: "Sube e indexa tus textos.",
              Icon: FileText,
            },
            {
              to: "/academia" as const,
              title: "Academia",
              text: "Cursos con ejercicio y certificado.",
              Icon: GraduationCap,
            },
            {
              to: "/dialogues" as const,
              title: "Diálogos",
              text: "Conversa con citas y guarda.",
              Icon: MessageCircle,
            },
            {
              to: "/podcast" as const,
              title: "Podcast",
              text: "Resume tus diálogos en audio.",
              Icon: Podcast,
            },
            {
              to: "/account" as const,
              title: "Cuenta",
              text: "Perfil, seguridad y datos.",
              Icon: User,
            },
          ].map(({ to, title, text, Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-start gap-3 rounded-lg border border-line bg-background p-3 transition-colors hover:border-gold/40"
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <span>
                <span className="block font-serif text-lg text-foreground">{title}</span>
                <span className="block font-serif text-sm leading-snug text-muted-foreground">
                  {text}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <Interlocutor />

      <section className="mt-16">
        <div className="text-center">
          <h2 className="font-serif text-3xl text-foreground">Los seis ejes</h2>
          <p className="mx-auto mt-2 max-w-xl font-serif text-lg text-muted-foreground">
            No son conceptos estáticos, sino fuerzas operativas que configuran la realidad social y
            psicológica.
          </p>
        </div>

        <ul className="mt-7 grid gap-3 sm:grid-cols-2">
          {EJES.map((eje) => (
            <li
              key={eje.id}
              className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-gold/30"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: eje.color }}
                  aria-hidden="true"
                />
                <h3 className="font-serif text-xl text-foreground">{eje.nombre}</h3>
              </div>
              <p className="mt-1.5 flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                {eje.pregunta}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </SiteShell>
  );
}
