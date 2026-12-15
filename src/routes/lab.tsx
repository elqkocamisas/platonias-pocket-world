import { createFileRoute } from "@tanstack/react-router";
import { Lightbulb, MessageCircle, Sparkles } from "lucide-react";
import { useState } from "react";

import { SiteShell } from "@/components/site-shell";
import { FILOSOFIAS, RESPUESTAS_SOCRATICAS, pick } from "@/lib/lagrange";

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
          "Academia Socrática: diálogo con el Oráculo sobre miedo, control, legitimidad y silencio.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Laboratorio,
});

type Turno = { autor: "tu" | "oraculo"; texto: string };

function Laboratorio() {
  const [filosofiaId, setFilosofiaId] = useState(FILOSOFIAS[0]?.id ?? "miedo");
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [entrada, setEntrada] = useState("");

  const filosofia = FILOSOFIAS.find((f) => f.id === filosofiaId) ?? FILOSOFIAS[0];
  if (!filosofia) return null;

  const enviar = () => {
    const texto = entrada.trim();
    if (!texto) return;
    setTurnos((prev) => [
      ...prev,
      { autor: "tu", texto },
      { autor: "oraculo", texto: pick(RESPUESTAS_SOCRATICAS, prev[prev.length - 1]?.texto) },
    ]);
    setEntrada("");
  };

  return (
    <SiteShell>
      <section className="pt-10 text-center">
        <span className="inline-block rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-gold">
          Academia
        </span>
        <h1 className="mt-4 font-serif text-4xl text-foreground sm:text-5xl">El Laboratorio</h1>
        <p className="mx-auto mt-4 max-w-xl font-serif text-lg leading-relaxed text-muted-foreground">
          Este no es un espacio para encontrar consuelo. Es un espejo dialéctico que te devuelve
          preguntas incómodas, no respuestas tranquilizadoras.
        </p>
      </section>

      <section className="mt-8">
        <div className="flex items-center gap-3">
          <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
          <h2 className="font-serif text-xl text-foreground">Academia Socrática</h2>
          <span className="rounded-full border border-line px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
            {FILOSOFIAS.length} disponibles
          </span>
        </div>

        <label className="mt-4 block">
          <span className="sr-only">Elegir filosofía</span>
          <select
            value={filosofiaId}
            onChange={(event) => setFilosofiaId(event.target.value)}
            className="w-full appearance-none rounded-md border border-input bg-surface px-4 py-3 font-serif text-lg text-foreground outline-none focus:border-gold/50"
          >
            {FILOSOFIAS.map((f) => (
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
              {filosofia.nombre}
            </h3>
            <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 font-mono text-xs text-gold">
              {filosofia.ambito}
            </span>
          </div>

          <p className="mt-3 font-serif text-base leading-relaxed text-muted-foreground">
            {filosofia.descripcion}
          </p>

          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs text-muted-foreground">
            <span>
              Dificultad: <span className="text-foreground">{filosofia.dificultad}</span>
            </span>
            <span>
              Tensión: <span className="text-foreground">{filosofia.tension}</span>
            </span>
          </div>

          <ul className="mt-4 flex flex-wrap gap-2">
            {filosofia.reglas.map((regla) => (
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

      <section className="mt-10 rounded-xl border border-line bg-surface p-5">
        <h2 className="flex items-center gap-2 font-serif text-2xl text-foreground">
          <MessageCircle className="h-5 w-5 text-gold" aria-hidden="true" />
          Diálogo Socrático
        </h2>
        <p className="mt-2 font-serif text-base leading-relaxed text-muted-foreground">
          Inicia una conversación profunda con el Oráculo. Cada respuesta tuya generará una nueva
          pregunta que desafía tus asunciones y expone contradicciones. No hay respuestas correctas,
          solo fricción productiva.
        </p>

        {turnos.length > 0 ? (
          <ul className="mt-5 space-y-3">
            {turnos.map((turno, i) => (
              <li
                key={i}
                className={`rounded-lg border p-3 font-serif text-base leading-snug ${
                  turno.autor === "tu"
                    ? "ml-6 border-line bg-background text-foreground"
                    : "mr-6 border-gold/25 bg-background text-gold"
                }`}
              >
                {turno.texto}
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
            placeholder="Di lo que crees"
            aria-label="Tu afirmación para el Oráculo"
            className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2.5 font-serif text-base text-foreground outline-none placeholder:text-muted-foreground focus:border-gold/50"
          />
          <button
            type="button"
            onClick={enviar}
            className="rounded-md bg-primary px-4 py-2.5 font-mono text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Comenzar Diálogo
          </button>
        </div>

        <p className="mt-3 font-mono text-[11px] text-muted-foreground">
          Nota: Para guardar tus diálogos necesitas iniciar sesión
        </p>
      </section>

      <section className="mt-8 rounded-xl border border-gold/25 bg-gold/5 p-5 text-center">
        <h2 className="font-mono text-[11px] uppercase tracking-widest text-gold">Regla de Oro</h2>
        <p className="mt-2 font-serif text-lg italic leading-relaxed text-foreground">
          “El sistema rechaza respuestas terapéuticas o soluciones políticas. Solo devuelve
          contradicciones estructurales. Si el resultado no incomoda, se descarta.”
        </p>
      </section>
    </SiteShell>
  );
}
