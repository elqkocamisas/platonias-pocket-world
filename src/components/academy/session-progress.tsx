type Props = {
  attempts: number;
  total: number;
  correct: number;
  partial: number;
  incorrect: number;
};

export function SessionProgress({ attempts, total, correct, partial, incorrect }: Props) {
  const percent = total > 0 ? Math.min(100, Math.round((attempts / total) * 100)) : 0;

  return (
    <section
      className="rounded-xl border border-line bg-surface p-4"
      aria-label="Progreso de la sesión"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          Sesión de estudio
        </p>
        <p className="font-mono text-[11px] text-gold">
          {attempts} de {total} preguntas
        </p>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label="Porcentaje de la sesión completado"
        className="mt-2 h-2 overflow-hidden rounded-full bg-accent"
      >
        <div
          className="h-full rounded-full bg-gold transition-[width]"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px] text-muted-foreground">
        <span>Correctas: {correct}</span>
        <span>Parciales: {partial}</span>
        <span>Incorrectas: {incorrect}</span>
      </p>
    </section>
  );
}
