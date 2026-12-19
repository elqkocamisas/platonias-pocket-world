import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Database,
  Lightbulb,
  Loader2,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Wand2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { SiteShell } from "@/components/site-shell";
import { SourceUploader } from "@/components/source-uploader";
import { formatNumber } from "@/lib/format";
import { DISCIPLINAS } from "@/lib/lagrange";
import {
  activeChunks,
  composeFromSource,
  composeCriticalDialogue,
  retrieve,
  type RagCitation,
} from "@/lib/rag";
import { useCorpusEnabled, useRagCorpus } from "@/lib/rag-store";

export const Route = createFileRoute("/lab")({
  head: () => ({
    meta: [
      { title: "El Laboratorio · Sistema Lagrange" },
      {
        name: "description",
        content:
          "Un espejo dialéctico que te devuelve preguntas incómodas, no respuestas tranquilizadoras.",
      },
      { property: "og:title", content: "El Laboratorio · Sistema Lagrange" },
      {
        property: "og:description",
        content:
          "Laboratorio multidisciplinar: diálogo con el sistema sobre miedo, control, legitimidad y silencio.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Laboratorio,
});

type Turno = {
  autor: "tu" | "oraculo";
  texto: string;
  citas?: RagCitation[];
  recuperados?: number;
  fuentes?: number;
};

function Laboratorio() {
  const corpus = useRagCorpus();
  const [usarFuentes, setUsarFuentes] = useCorpusEnabled();
  const [disciplinaId, setDisciplinaId] = useState(DISCIPLINAS[0]?.id ?? "miedo");
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [entrada, setEntrada] = useState("");

  const disciplina = DISCIPLINAS.find((f) => f.id === disciplinaId) ?? DISCIPLINAS[0];
  if (!disciplina) return null;

  const systemTurns = turnos.filter((turno) => turno.autor === "oraculo").length;
  const lastSystem = [...turnos].reverse().find((turno) => turno.autor === "oraculo")?.texto;
  const hasSources = corpus.stats.activeDocuments > 0;
  const sourcesEnabled = usarFuentes && hasSources;

  const enviar = () => {
    const texto = entrada.trim();
    if (!texto) return;

    let hits = sourcesEnabled ? retrieve(corpus.index, texto, { limit: 4 }) : [];
    if (sourcesEnabled && hits.length === 0) {
      hits = retrieve(corpus.index, `${texto} ${disciplina.nombre} ${disciplina.descripcion}`, {
        limit: 4,
      });
    }

    const result = composeCriticalDialogue(texto, disciplina, hits, systemTurns, lastSystem);
    const fuentes = new Set(result.hits.map((hit) => hit.chunk.docId)).size;

    setTurnos((prev) => [
      ...prev,
      { autor: "tu", texto },
      {
        autor: "oraculo",
        texto: result.texto,
        citas: result.citas,
        recuperados: result.hits.length,
        fuentes,
      },
    ]);
    setEntrada("");
  };

  const provocarDesdeFuente = () => {
    const chunks = activeChunks(corpus.documents);
    const chunk = chunks[Math.floor(Math.random() * chunks.length)];
    if (!chunk) {
      toast.error("Sube al menos una fuente activa para provocar una pregunta.");
      return;
    }

    const result = composeFromSource(chunk, disciplina, systemTurns);
    setTurnos((prev) => [
      ...prev,
      {
        autor: "oraculo",
        texto: result.texto,
        citas: result.citas,
        recuperados: 1,
        fuentes: 1,
      },
    ]);
  };

  return (
    <SiteShell>
      <section className="pt-10 text-center">
        <span className="inline-block rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-gold">
          Multidisciplinar
        </span>
        <h1 className="mt-4 font-serif text-4xl text-foreground sm:text-5xl">El Laboratorio</h1>
        <p className="mx-auto mt-4 max-w-xl font-serif text-lg leading-relaxed text-muted-foreground">
          Este no es un espacio para acumular respuestas. Es un laboratorio de preguntas que te
          obliga a mirar evidencias, intereses y consecuencias.
        </p>
      </section>

      <section className="mt-8">
        <div className="flex items-center gap-3">
          <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
          <h2 className="font-serif text-xl text-foreground">Laboratorio multidisciplinar</h2>
          <span className="rounded-full border border-line px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
            {DISCIPLINAS.length} disponibles
          </span>
        </div>

        <label className="mt-4 block">
          <span className="sr-only">Elegir disciplina</span>
          <select
            value={disciplinaId}
            onChange={(event) => setDisciplinaId(event.target.value)}
            className="w-full appearance-none rounded-md border border-input bg-surface px-4 py-3 font-serif text-lg text-foreground outline-none focus:border-gold/50"
          >
            {DISCIPLINAS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nombre}
              </option>
            ))}
          </select>
        </label>

        <article className="mt-4 rounded-xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-serif text-xl text-foreground">
              <Lightbulb className="h-4 w-4 text-gold" aria-hidden="true" />
              {disciplina.nombre}
            </h3>
            <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 font-mono text-xs text-gold">
              {disciplina.ambito}
            </span>
          </div>

          <p className="mt-3 font-serif text-base leading-relaxed text-muted-foreground">
            {disciplina.descripcion}
          </p>

          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs text-muted-foreground">
            <span>
              Dificultad: <span className="text-foreground">{disciplina.dificultad}</span>
            </span>
            <span>
              Tensión: <span className="text-foreground">{disciplina.tension}</span>
            </span>
          </div>

          <ul className="mt-4 flex flex-wrap gap-2">
            {disciplina.reglas.map((regla) => (
              <li
                key={regla}
                className="rounded-full bg-accent px-3 py-1 font-mono text-[11px] text-foreground"
              >
                {regla}
              </li>
            ))}
          </ul>
        </article>
      </section>

      <section className="mt-8 rounded-xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-serif text-xl text-foreground">
            <Database className="h-4 w-4 text-gold" aria-hidden="true" />
            Corpus de trabajo
          </h2>
          <Link to="/sources" className="font-mono text-xs text-gold hover:underline">
            Gestionar fuentes
          </Link>
        </div>

        {corpus.loading ? (
          <p className="mt-3 flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Cargando tu corpus local…
          </p>
        ) : hasSources ? (
          <>
            <p className="mt-2 font-serif text-base leading-relaxed text-muted-foreground">
              {`${formatNumber(corpus.stats.activeDocuments)} ${
                corpus.stats.activeDocuments === 1 ? "fuente activa" : "fuentes activas"
              } · ${formatNumber(corpus.stats.chunks)} fragmentos · ${formatNumber(
                corpus.stats.chars,
              )} caracteres indexados en este dispositivo.`}
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {corpus.documents
                .filter((document) => document.active)
                .slice(0, 4)
                .map((document) => (
                  <li
                    key={document.id}
                    className="max-w-full truncate rounded-full border border-gold/20 bg-gold/5 px-2.5 py-1 font-mono text-[11px] text-gold"
                  >
                    {document.name}
                  </li>
                ))}
              {corpus.stats.activeDocuments > 4 ? (
                <li className="rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
                  +{formatNumber(corpus.stats.activeDocuments - 4)} más
                </li>
              ) : null}
            </ul>

            <button
              type="button"
              role="switch"
              aria-checked={usarFuentes}
              onClick={() => setUsarFuentes(!usarFuentes)}
              className="mt-4 inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 font-mono text-xs text-foreground transition-colors hover:bg-accent"
            >
              <span
                className={`relative inline-block h-5 w-9 shrink-0 rounded-full transition-colors ${
                  usarFuentes ? "bg-gold/40" : "bg-accent"
                }`}
                aria-hidden="true"
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full transition-transform ${
                    usarFuentes ? "translate-x-4 bg-gold" : "translate-x-0 bg-muted-foreground"
                  }`}
                />
              </span>
              {usarFuentes ? "Diálogo sobre mis fuentes" : "Preguntas generales"}
            </button>
          </>
        ) : (
          <>
            <p className="mt-2 font-serif text-base leading-relaxed text-muted-foreground">
              {corpus.stats.documents > 0
                ? "Todas tus fuentes están excluidas. Activa alguna o añade un texto nuevo para que el sistema pueda citarlo."
                : "El sistema todavía piensa en abstracto. Sube un ensayo, un capítulo o tus notas para que el diálogo guiado se realice sobre tus datos."}
            </p>
            <div className="mt-4">
              <SourceUploader corpus={corpus} compact />
            </div>
          </>
        )}
      </section>

      <section className="mt-10 rounded-xl border border-line bg-surface p-5">
        <h2 className="flex items-center gap-2 font-serif text-2xl text-foreground">
          <MessageCircle className="h-5 w-5 text-gold" aria-hidden="true" />
          Diálogo crítico
        </h2>
        <p className="mt-2 font-serif text-base leading-relaxed text-muted-foreground">
          Cada intervención tuya se convierte en una búsqueda: el sistema recupera pasajes de tus
          fuentes y formula una pregunta que cita lo que ha leído. Sin fuentes, la fricción sigue,
          pero es más abstracta.
        </p>

        {turnos.length > 0 ? (
          <ul className="mt-5 space-y-3" aria-live="polite">
            {turnos.map((turno, i) => (
              <li
                key={i}
                className={`rounded-lg border p-3 font-serif text-base leading-snug ${
                  turno.autor === "tu"
                    ? "ml-6 border-line bg-background text-foreground"
                    : "mr-6 border-gold/25 bg-background text-gold"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 flex-1">{turno.texto}</p>
                  {turno.autor === "oraculo" && turno.citas && turno.citas.length > 0 ? (
                    <span className="shrink-0 rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-gold">
                      RAG
                    </span>
                  ) : null}
                </div>

                {turno.autor === "oraculo" && turno.citas && turno.citas.length > 0 ? (
                  <details className="mt-2 border-t border-gold/20 pt-2">
                    <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-widest text-gold/80">
                      {`Fundamento: ${turno.recuperados ?? turno.citas.length} fragmentos de ${
                        turno.fuentes ?? 1
                      } ${(turno.fuentes ?? 1) === 1 ? "fuente" : "fuentes"}`}
                    </summary>
                    <ul className="mt-2 space-y-2">
                      {turno.citas.map((cita, index) => (
                        <li
                          key={`${cita.docId}-${index}`}
                          className="rounded-md border border-gold/15 bg-surface/60 p-2"
                        >
                          <p className="font-mono text-[10px] text-gold">
                            {cita.docName} · relevancia {cita.score.toFixed(2)}
                          </p>
                          <p className="mt-1 font-serif text-sm italic leading-snug text-muted-foreground">
                            “{cita.quote}”
                          </p>
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}

                {turno.autor === "oraculo" && (!turno.citas || turno.citas.length === 0) ? (
                  <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    Sin fuentes recuperadas · pregunta general
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <input
            value={entrada}
            onChange={(event) => setEntrada(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") enviar();
            }}
            placeholder={sourcesEnabled ? "Di lo que crees sobre tus fuentes" : "Di lo que crees"}
            aria-label="Tu afirmación para el sistema"
            className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2.5 font-serif text-base text-foreground outline-none placeholder:text-muted-foreground focus:border-gold/50"
          />
          <button
            type="button"
            onClick={enviar}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2.5 font-mono text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            {turnos.length === 0 ? "Comenzar diálogo" : "Preguntar"}
          </button>
        </div>

        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={provocarDesdeFuente}
            disabled={!sourcesEnabled}
            title={
              sourcesEnabled
                ? "Elegir un fragmento al azar y preguntar sobre él"
                : "Activa tus fuentes para provocar una pregunta"
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-gold/30 px-3 py-2 font-mono text-xs text-gold transition-colors hover:bg-gold/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
            Provocar desde una fuente
          </button>
          {turnos.length > 0 ? (
            <button
              type="button"
              onClick={() => setTurnos([])}
              className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-2 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Nuevo diálogo
            </button>
          ) : null}
        </div>

        <p className="mt-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
          {sourcesEnabled
            ? "RAG local: cada pregunta cita los pasajes recuperados. Tus fuentes no salen de este dispositivo."
            : hasSources
              ? "Tienes fuentes, pero el diálogo fundamentado está desactivado."
              : "Aún sin fuentes: las preguntas son generales. Sube un texto para que el sistema lo cite."}
        </p>
        <p className="mt-1 font-mono text-[11px] text-muted-foreground">
          Nota: Para guardar tus diálogos necesitas iniciar sesión
        </p>
      </section>

      <section className="mt-8 rounded-xl border border-gold/25 bg-gold/5 p-5 text-center">
        <h2 className="font-mono text-[11px] uppercase tracking-widest text-gold">
          Regla de trabajo
        </h2>
        <p className="mt-2 font-serif text-lg italic leading-relaxed text-foreground">
          “El sistema no ofrece soluciones cerradas. Devuelve preguntas, evidencia y consecuencias
          para que decidas con criterio.”
        </p>
      </section>
    </SiteShell>
  );
}
