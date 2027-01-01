import { ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";

const TOTAL_TURNS = 40;

export function LearningProgress({
  turns,
  ready,
  documentName,
  compact = false,
  showAction = true,
}: {
  turns: number;
  ready: boolean;
  documentName?: string | null;
  compact?: boolean;
  showAction?: boolean;
}) {
  const clamped = Math.min(TOTAL_TURNS, Math.max(0, turns));
  const percent = Math.round((clamped / TOTAL_TURNS) * 100);

  return (
    <div className={`rounded-2xl border border-line bg-surface ${compact ? "p-4" : "p-5 sm:p-6"}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold">Examen</p>
          <p className="mt-1 font-serif text-2xl text-foreground">
            {ready ? "Listo" : `${clamped}/40`}
          </p>
          <p className="mt-1 truncate font-sans text-xs text-muted-foreground">
            {documentName ?? "Sin fuente"}
          </p>
        </div>
        <span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-sans text-xs font-bold text-gold">
          {ready ? "40/40" : `${percent}%`}
        </span>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-accent" aria-hidden="true">
        <div
          className="h-full rounded-full bg-gold transition-[width] duration-300"
          style={{ width: `${ready ? 100 : percent}%` }}
        />
      </div>

      {showAction ? (
        <div className="mt-4">
          <Link
            to={ready ? "/aprender/examen" : "/aprender/estudio"}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {ready ? "Empezar examen" : clamped > 0 ? "Continuar estudio" : "Empezar estudio"}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
