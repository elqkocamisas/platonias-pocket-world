import { AlertCircle, CheckCircle2, XCircle } from "lucide-react";

import type { AnswerEvaluation } from "@/lib/academy";
import { EvidenceButton } from "@/components/workspace/evidence-sheet";

const VERDICT = {
  correct: {
    label: "Correcto",
    Icon: CheckCircle2,
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
  },
  partial: {
    label: "Parcial",
    Icon: AlertCircle,
    className: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200",
  },
  incorrect: {
    label: "Incorrecto",
    Icon: XCircle,
    className: "border-destructive/40 bg-destructive/10 text-destructive-foreground",
  },
} as const;

export function FeedbackPanel({ evaluation }: { evaluation: AnswerEvaluation }) {
  const { label, Icon, className } = VERDICT[evaluation.verdict];

  return (
    <section
      aria-live="polite"
      aria-label="Resultado de la respuesta"
      className={`mt-4 rounded-xl border p-4 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest">
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </p>
        <p className="font-mono text-xs">Puntuación: {Math.round(evaluation.score * 100)}%</p>
      </div>
      <p className="mt-2 font-serif text-base leading-relaxed">{evaluation.reasoning}</p>
      {evaluation.citation ? (
        <div className="mt-2">
          <p className="border-l-2 border-current pl-3 font-serif text-sm italic opacity-90">
            «{evaluation.citation.quote}»
          </p>
          <div className="mt-2 pl-3">
            <EvidenceButton citation={evaluation.citation} label="Abrir cita" />
          </div>
        </div>
      ) : null}
    </section>
  );
}
