import { createFileRoute } from "@tanstack/react-router";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { useState } from "react";

import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
import { SiteShell } from "@/components/site-shell";
import { LibraryTabs } from "@/components/workspace/surface-tabs";
import { useWorkspaceSync } from "@/components/workspace/workspace-context";

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: "Mapa de debate · Lagrange Academia" },
      {
        name: "description",
        content:
          "Un grafo de tensiones. Los nodos no representan conceptos estáticos, sino campos de fuerza que se intensifican con tu interacción.",
      },
      { property: "og:title", content: "Mapa de debate · Lagrange Academia" },
      {
        property: "og:description",
        content:
          "Un grafo de tensiones entre miedo, control, legitimidad, silencio y responsabilidad.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Mapa,
});

type Nodo = {
  id: string;
  label: string;
  x: number;
  y: number;
  color: string;
};

const NODOS: readonly Nodo[] = [
  { id: "miedo", label: "Miedo", x: 50, y: 46, color: "var(--chart-1)" },
  { id: "control", label: "Control", x: 50, y: 14, color: "var(--gold)" },
  { id: "salud", label: "Salud Mental", x: 80, y: 24, color: "var(--chart-4)" },
  { id: "legitimidad", label: "Legitimidad", x: 20, y: 68, color: "var(--chart-2)" },
  { id: "responsabilidad", label: "Responsabilidad", x: 80, y: 68, color: "var(--chart-3)" },
  { id: "silencio", label: "Silencio", x: 50, y: 88, color: "var(--silencio)" },
];

const ARISTAS: readonly [string, string][] = [
  ["miedo", "control"],
  ["miedo", "salud"],
  ["miedo", "legitimidad"],
  ["miedo", "responsabilidad"],
  ["miedo", "silencio"],
  ["control", "legitimidad"],
  ["control", "salud"],
  ["legitimidad", "responsabilidad"],
  ["responsabilidad", "salud"],
  ["silencio", "legitimidad"],
  ["silencio", "responsabilidad"],
];

const LEYENDA = [
  {
    color: "var(--chart-1)",
    titulo: "Tensión Alta",
    texto: "Nodos en conflicto activo. La fricción genera movimiento crítico.",
  },
  {
    color: "var(--gold)",
    titulo: "Conexión",
    texto: "Relaciones estructurales entre campos de poder y control.",
  },
  {
    color: "var(--chart-3)",
    titulo: "Punto de Inflexión",
    texto: "Donde la pregunta correcta puede desestabilizar el sistema.",
  },
];

function nodo(id: string): Nodo {
  const encontrado = NODOS.find((n) => n.id === id);
  if (!encontrado) throw new Error(`Nodo desconocido: ${id}`);
  return encontrado;
}

function Mapa() {
  useWorkspaceSync({ document: null, concept: "Mapa de debate", nextReviewAt: null });
  const [foco, setFoco] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  const activo = (id: string) => foco === null || foco === id;

  return (
    <SiteShell>
      <section className="pt-6 sm:pt-8">
        <Breadcrumbs
          items={[
            { label: "Inicio", to: "/" },
            { label: "Biblioteca", to: "/sources" },
            { label: "Debate" },
          ]}
        />
        <h1 className="font-serif text-4xl text-foreground sm:text-5xl">Mapa de debate</h1>
        <p className="mx-auto mt-4 max-w-xl font-serif text-lg leading-relaxed text-muted-foreground">
          Un grafo de tensiones. Los nodos no representan conceptos estáticos, sino campos de fuerza
          que se intensifican con tu interacción.
        </p>
        <div className="flex justify-center">
          <LibraryTabs current="mapa" />
        </div>
      </section>

      <section className="mt-8 rounded-xl border border-line bg-surface p-3">
        <div className="flex flex-wrap gap-2 p-1">
          <button
            type="button"
            onClick={() => setFoco(null)}
            aria-pressed={foco === null}
            className={`rounded-md px-3 py-1.5 font-mono text-xs transition-colors ${
              foco === null
                ? "bg-primary text-primary-foreground"
                : "border border-line text-muted-foreground hover:text-foreground"
            }`}
          >
            Todo
          </button>
          {NODOS.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setFoco(foco === n.id ? null : n.id)}
              aria-pressed={foco === n.id}
              className={`rounded-md px-3 py-1.5 font-mono text-xs transition-colors ${
                foco === n.id
                  ? "bg-primary text-primary-foreground"
                  : "border border-line text-muted-foreground hover:text-foreground"
              }`}
            >
              {n.label}
            </button>
          ))}
        </div>

        <svg
          viewBox="0 0 100 100"
          className="h-[380px] w-full touch-none select-none"
          role="img"
          aria-label="Grafo de tensiones entre miedo, control, salud mental, legitimidad, responsabilidad y silencio"
        >
          <g transform={`translate(50 50) scale(${zoom}) translate(-50 -50)`}>
            {ARISTAS.map(([a, b]) => {
              const origen = nodo(a);
              const destino = nodo(b);
              const visible = activo(a) && activo(b);
              return (
                <line
                  key={`${a}-${b}`}
                  x1={origen.x}
                  y1={origen.y}
                  x2={destino.x}
                  y2={destino.y}
                  stroke="var(--gold)"
                  strokeWidth={0.5}
                  opacity={visible ? 0.55 : 0.12}
                />
              );
            })}

            {NODOS.map((n) => (
              <g
                key={n.id}
                onClick={() => setFoco(foco === n.id ? null : n.id)}
                className="cursor-pointer"
                opacity={activo(n.id) ? 1 : 0.25}
              >
                <circle cx={n.x} cy={n.y} r={7} fill={n.color} opacity={0.14} />
                <circle cx={n.x} cy={n.y} r={3.2} fill={n.color} />
                <text
                  x={n.x}
                  y={n.y + 11.5}
                  textAnchor="middle"
                  fill="var(--foreground)"
                  style={{ fontSize: 3.4, fontFamily: "var(--font-mono)" }}
                >
                  {n.label}
                </text>
              </g>
            ))}
          </g>
        </svg>

        <div className="flex gap-2 p-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.2).toFixed(2)))}
            aria-label="Acercar"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-line text-foreground transition-colors hover:bg-accent"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(2)))}
            aria-label="Alejar"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-line text-foreground transition-colors hover:bg-accent"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setFoco(null);
            }}
            className="flex h-9 items-center gap-1.5 rounded-md border border-line px-3 font-mono text-xs text-foreground transition-colors hover:bg-accent"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </section>

      <section className="mt-6 space-y-3">
        {LEYENDA.map((item) => (
          <div key={item.titulo} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex items-center gap-2.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <h2 className="font-serif text-xl text-foreground">{item.titulo}</h2>
            </div>
            <p className="mt-1.5 font-serif text-base leading-relaxed text-muted-foreground">
              {item.texto}
            </p>
          </div>
        ))}
      </section>
    </SiteShell>
  );
}
