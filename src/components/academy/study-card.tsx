import { BookOpen, HelpCircle, MessageCircle, Quote } from "lucide-react";
import type { FormEvent } from "react";

import type { AnswerEvaluation, Explanation, Hint, Reprompt, StudyQuestion } from "@/lib/academy";
import { EvidenceButton } from "@/components/workspace/evidence-sheet";

import { FeedbackPanel } from "./feedback-panel";
import { HintList } from "./hint-list";

type Props = {
  question: StudyQuestion;
  answer: string;
  onAnswerChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  evaluation: AnswerEvaluation | null;
  hints: readonly Hint[];
  revealedHints: number;
  onRevealHint: () => void;
  reprompt: Reprompt | null;
  explanation: Explanation | null;
  canExplain: boolean;
  onExplain: () => void;
};

export function StudyCard({
  question,
  answer,
  onAnswerChange,
  onSubmit,
  disabled = false,
  evaluation,
  hints,
  revealedHints,
  onRevealHint,
  reprompt,
  explanation,
  canExplain,
  onExplain,
}: Props) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <article className="rounded-xl border border-gold/25 bg-surface p-5">
      <ol className="mb-4 flex flex-wrap items-center gap-2" aria-label="Pasos de la pregunta">
        <li className="rounded-full bg-gold/10 px-2.5 py-1 font-sans text-[11px] font-bold text-gold">
          1 · Lee
        </li>
        <li
          className={`rounded-full px-2.5 py-1 font-sans text-[11px] font-bold ${
            evaluation ? "bg-gold/10 text-gold" : "bg-secondary text-primary"
          }`}
        >
          2 · Responde
        </li>
        <li
          className={`rounded-full px-2.5 py-1 font-sans text-[11px] font-bold ${
            evaluation ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
          }`}
        >
          3 · Comprueba
        </li>
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-gold">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          {question.docName}
        </p>
        <span className="flex flex-wrap items-center gap-2">
          {question.audited ? (
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-700">
              Revisada
            </span>
          ) : null}
          <span className="rounded-full border border-line px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {question.conceptLabel}
          </span>
        </span>
      </div>

      <h2 className="mt-3 font-serif text-2xl leading-snug text-foreground">{question.prompt}</h2>

      <details className="mt-4 rounded-lg border border-line bg-background p-3">
        <summary className="flex min-h-11 cursor-pointer items-center font-mono text-xs text-gold">
          Ver el pasaje del texto
        </summary>
        <blockquote className="mt-2 border-l-2 border-gold/40 pl-3 font-serif text-base leading-relaxed text-muted-foreground">
          <Quote className="mb-1 h-4 w-4 text-gold/70" aria-hidden="true" />
          {question.citation.quote}
        </blockquote>
        <div className="mt-2 pl-3">
          <EvidenceButton citation={question.citation} />
        </div>
      </details>

      <form onSubmit={submit} className="mt-4">
        <label
          htmlFor="study-answer"
          className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground"
        >
          Tu respuesta
        </label>
        <textarea
          id="study-answer"
          value={answer}
          onChange={(event) => onAnswerChange(event.target.value)}
          rows={4}
          disabled={disabled}
          placeholder="Explica con tus palabras qué afirma el pasaje y qué consecuencia extrae."
          className="mt-2 w-full resize-y rounded-md border border-input bg-background px-3 py-2.5 font-serif text-base leading-relaxed text-foreground outline-none placeholder:text-muted-foreground focus:border-gold/50 disabled:opacity-60"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={disabled || answer.trim().length === 0}
            className="min-h-11 rounded-md bg-primary px-4 py-2.5 font-mono text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Comprobar respuesta
          </button>
          <p className="font-mono text-[10px] text-muted-foreground">
            {evaluation?.engine === "semantic"
              ? "La IA usa la fuente que autorizaste."
              : "La corrección se hace en tu dispositivo; tu respuesta no se envía."}
          </p>
        </div>
      </form>

      {evaluation ? <FeedbackPanel evaluation={evaluation} /> : null}

      <HintList hints={hints} revealed={revealedHints} onReveal={onRevealHint} />

      {reprompt && !explanation ? (
        <section
          aria-live="polite"
          className="mt-4 rounded-xl border border-line bg-background p-4"
        >
          <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-gold">
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Repregunta
          </p>
          <p className="mt-2 font-serif text-base leading-relaxed text-foreground">
            {reprompt.text}
          </p>
        </section>
      ) : null}

      {canExplain && !explanation ? (
        <button
          type="button"
          onClick={onExplain}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md border border-gold/30 px-4 py-2.5 font-mono text-xs text-gold transition-colors hover:bg-gold/10"
        >
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          Explícame
        </button>
      ) : null}

      {explanation ? (
        <section
          aria-live="polite"
          aria-label="Explicación"
          className="mt-4 rounded-xl border border-gold/25 bg-gold/5 p-4"
        >
          <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-gold">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Explicación
          </p>
          <p className="mt-2 font-serif text-base leading-relaxed text-foreground">
            {explanation.text}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <p className="font-mono text-[10px] text-muted-foreground">
              Fuente: {explanation.citation.docName}
            </p>
            <EvidenceButton citation={explanation.citation} />
          </div>
        </section>
      ) : null}
    </article>
  );
}
