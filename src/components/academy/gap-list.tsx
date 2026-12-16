import { AlertTriangle } from "lucide-react";

import { rankGaps, type Gap } from "@/lib/academy";

export function GapList({ gaps }: { gaps: readonly Gap[] }) {
  const ranked = rankGaps(gaps.filter((gap) => gap.failures > 0));

  if (ranked.length === 0) {
    return (
      <p className="rounded-xl border border-line bg-surface p-4 font-serif text-base text-muted-foreground">
        Todavía no hay lagunas registradas. Después de tus primeras respuestas aparecerán aquí las
        ideas que conviene revisar.
      </p>
    );
  }

  return (
    <ol className="space-y-2">
      {ranked.slice(0, 8).map((gap) => (
        <li key={gap.conceptId} className="rounded-xl border border-line bg-surface p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="inline-flex items-center gap-2 font-serif text-lg text-foreground">
                <AlertTriangle className="h-4 w-4 text-gold" aria-hidden="true" />
                {gap.label}
              </p>
              <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                {gap.docId === "" ? "Fuente local" : `Documento: ${gap.docId}`}
              </p>
            </div>
            <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-1 font-mono text-[10px] text-gold">
              Prioridad {gap.priority.toFixed(1)}
            </span>
          </div>
          <p className="mt-2 font-mono text-[10px] text-muted-foreground">
            {gap.failures} de {gap.attempts} intentos sin resolver · último resultado:{" "}
            {gap.lastVerdict === "correct"
              ? "correcto"
              : gap.lastVerdict === "partial"
                ? "parcial"
                : "incorrecto"}
          </p>
        </li>
      ))}
    </ol>
  );
}
