import { Lightbulb } from "lucide-react";

import type { Hint } from "@/lib/academy";

type Props = {
  hints: readonly Hint[];
  revealed: number;
  onReveal: () => void;
};

export function HintList({ hints, revealed, onReveal }: Props) {
  return (
    <section className="mt-4 rounded-xl border border-line bg-surface p-4" aria-label="Pistas">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="inline-flex items-center gap-2 font-serif text-lg text-foreground">
          <Lightbulb className="h-4 w-4 text-gold" aria-hidden="true" />
          Pistas
        </h3>
        <button
          type="button"
          onClick={onReveal}
          disabled={revealed >= hints.length}
          className="rounded-md border border-gold/30 px-3 py-1.5 font-mono text-[11px] text-gold transition-colors hover:bg-gold/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {revealed === 0
            ? "Pedir una pista"
            : revealed >= hints.length
              ? "Sin más pistas"
              : "Siguiente pista"}
        </button>
      </div>

      {revealed === 0 ? (
        <p className="mt-3 font-serif text-base text-muted-foreground">
          Las pistas no contienen la respuesta. Solo te ayudan a mirar el pasaje desde otro ángulo.
        </p>
      ) : (
        <ol className="mt-3 space-y-2">
          {hints.slice(0, revealed).map((hint) => (
            <li
              key={hint.level}
              className="rounded-md border border-gold/15 bg-background p-3 font-serif text-base leading-relaxed text-foreground"
            >
              <span className="mr-2 font-mono text-[10px] uppercase tracking-widest text-gold">
                Pista {hint.level}
              </span>
              {hint.text}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
