import { ArrowRight, Sparkles } from "lucide-react";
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
  const remaining = Math.max(0, TOTAL_TURNS - clamped);

  return (
    <div className={`rounded-2xl border border-line bg-surface ${compact ? "p-4" : "p-5 sm:p-6"}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold">
            Tu próximo examen
          </p>
          <p className="mt-1 font-serif text-2xl text-foreground">
            {ready ? "Examen listo" : `${clamped} de ${TOTAL_TURNS} intercambios`}
          </p>
          <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">
            {ready
              ? "Ya puedes hacer el test de 40 preguntas."
              : documentName
                ? `Sigue conversando sobre «${documentName}». Te faltan ${remaining}.`
                : "Elige una fuente y empieza a conversar."}
          </p>
        </div>
        <span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-sans text-xs font-bold text-gold">
          {ready ? "Listo" : `${percent}%`}
        </span>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-accent" aria-hidden="true">
        <div
          className="h-full rounded-full bg-gold transition-[width] duration-300"
          style={{ width: `${ready ? 100 : percent}%` }}
        />
      </div>

      {showAction || !ready ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {showAction ? (
            <Link
              to={ready ? "/aprender/examen" : "/aprender/estudio"}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {ready ? "Hacer el examen" : "Seguir estudiando"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}
          {!ready ? (
            <span className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line px-3 py-2 font-sans text-[11px] font-semibold text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              Se guarda en este dispositivo
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
