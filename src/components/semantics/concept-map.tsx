import { BookOpen, Network, Quote } from "lucide-react";
import { useMemo } from "react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { EvidenceButton } from "@/components/workspace/evidence-sheet";
import type { RagCitation } from "@/lib/rag";
import { normalizeConceptLabel } from "@/lib/semantics/merge";
import type { SemanticConcept } from "@/lib/semantics/types";

type MapNode = {
  concept: SemanticConcept;
  x: number;
  y: number;
  color: string;
};

const COLORS = [
  "var(--chart-2)",
  "var(--chart-4)",
  "var(--chart-1)",
  "var(--chart-3)",
  "var(--chart-5)",
  "var(--gold)",
];

function shortLabel(value: string, max = 18): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function layout(concepts: readonly SemanticConcept[]): MapNode[] {
  const visible = concepts.slice(0, 10);
  const center = 50;
  const radius = visible.length === 1 ? 0 : 34;

  return visible.map((concept, index) => {
    const angle = (index / Math.max(visible.length, 1)) * Math.PI * 2 - Math.PI / 2;
    return {
      concept,
      x: center + Math.cos(angle) * radius,
      y: center + Math.sin(angle) * radius,
      color: COLORS[index % COLORS.length] ?? "var(--gold)",
    };
  });
}

export function ConceptMap({
  concepts,
  onSelect,
}: {
  concepts: readonly SemanticConcept[];
  onSelect: (concept: SemanticConcept) => void;
}) {
  const nodes = useMemo(() => layout(concepts), [concepts]);
  const byLabel = useMemo(
    () => new Map(nodes.map((node) => [normalizeConceptLabel(node.concept.label), node])),
    [nodes],
  );
  const edges = useMemo(() => {
    const pairs: { from: MapNode; to: MapNode; key: string }[] = [];
    for (const node of nodes) {
      for (const relation of node.concept.relations) {
        const target = byLabel.get(normalizeConceptLabel(relation));
        if (!target || target.concept.id === node.concept.id) continue;
        const key = [node.concept.id, target.concept.id].sort().join(":");
        if (pairs.some((pair) => pair.key === key)) continue;
        pairs.push({ from: node, to: target, key });
      }
    }
    return pairs;
  }, [byLabel, nodes]);

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-line bg-background">
      <svg
        viewBox="0 0 100 100"
        className="h-[360px] w-full touch-none select-none sm:h-[420px]"
        role="img"
        aria-label={`Mapa conceptual con ${nodes.length} conceptos`}
      >
        {edges.map((edge) => (
          <line
            key={edge.key}
            x1={edge.from.x}
            y1={edge.from.y}
            x2={edge.to.x}
            y2={edge.to.y}
            stroke="var(--gold)"
            strokeWidth={0.45}
            opacity={0.35}
          />
        ))}

        {nodes.map((node) => (
          <g
            key={node.concept.id}
            role="button"
            tabIndex={0}
            aria-label={`Abrir ${node.concept.label}`}
            onClick={() => onSelect(node.concept)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelect(node.concept);
              }
            }}
            className="cursor-pointer outline-none focus-visible:opacity-80"
          >
            <title>{node.concept.label}</title>
            <circle cx={node.x} cy={node.y} r={8} fill={node.color} opacity={0.12} />
            <circle cx={node.x} cy={node.y} r={3.4} fill={node.color} />
            <text
              x={node.x}
              y={node.y + 12}
              textAnchor="middle"
              fill="var(--foreground)"
              style={{ fontSize: 3.1, fontFamily: "var(--font-mono)" }}
            >
              {shortLabel(node.concept.label)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function ConceptList({
  concepts,
  onSelect,
}: {
  concepts: readonly SemanticConcept[];
  onSelect: (concept: SemanticConcept) => void;
}) {
  return (
    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
      {concepts.map((concept) => (
        <li key={concept.id}>
          <button
            type="button"
            onClick={() => onSelect(concept)}
            className="flex min-h-11 w-full items-start gap-3 rounded-xl border border-line bg-background p-3 text-left transition-colors hover:border-gold/40 hover:bg-accent/40"
          >
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold/25 bg-gold/10">
              <Network className="h-4 w-4 text-gold" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-serif text-base text-foreground">
                {concept.label}
              </span>
              <span className="mt-0.5 line-clamp-2 block font-sans text-xs leading-relaxed text-muted-foreground">
                {concept.definition}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ConceptDetailSheet({
  concept,
  docName,
  onOpenChange,
}: {
  concept: SemanticConcept | null;
  docName: string;
  onOpenChange: (open: boolean) => void;
}) {
  const citation: RagCitation | null = concept
    ? {
        docId: concept.docId,
        docName,
        quote: concept.citation,
        score: 1,
      }
    : null;

  return (
    <Sheet open={Boolean(concept)} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[min(96vw,34rem)] overflow-y-auto p-0">
        <SheetHeader className="border-b border-line bg-secondary/40 p-5 text-left">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
            Concepto del mapa
          </p>
          <SheetTitle className="mt-1 break-words font-serif text-3xl">
            {concept?.label ?? "Concepto"}
          </SheetTitle>
          <SheetDescription className="font-serif text-sm text-muted-foreground">
            {docName}
          </SheetDescription>
        </SheetHeader>

        {concept ? (
          <div className="space-y-6 p-5">
            <section>
              <h3 className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-gold">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Definición
              </h3>
              <p className="mt-2 font-serif text-lg leading-relaxed text-foreground">
                {concept.definition}
              </p>
            </section>

            <section>
              <h3 className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-gold">
                <Quote className="h-3.5 w-3.5" aria-hidden="true" />
                Cita del texto
              </h3>
              <blockquote className="mt-2 border-l-2 border-gold/40 pl-3 font-serif text-base italic leading-relaxed text-muted-foreground">
                «{concept.citation}»
              </blockquote>
              {citation ? (
                <div className="mt-3">
                  <EvidenceButton citation={citation} label="Abrir el pasaje" />
                </div>
              ) : null}
            </section>

            {concept.relations.length > 0 ? (
              <section>
                <h3 className="font-mono text-[11px] uppercase tracking-widest text-gold">
                  Se relaciona con
                </h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {concept.relations.map((relation) => (
                    <li
                      key={relation}
                      className="rounded-full border border-line bg-background px-3 py-1.5 font-sans text-xs font-semibold text-foreground"
                    >
                      {relation}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
