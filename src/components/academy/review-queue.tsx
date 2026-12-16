import { CalendarClock } from "lucide-react";

import type { ReviewState, StudyQuestion } from "@/lib/academy";
import { isDue } from "@/lib/academy";

type Props = {
  reviews: readonly ReviewState[];
  questions: readonly StudyQuestion[];
  now?: Date;
};

export function ReviewQueue({ reviews, questions, now = new Date() }: Props) {
  const byId = new Map(questions.map((question) => [question.id, question]));
  const due = reviews
    .filter((review) => isDue(review, now) && byId.has(review.questionId))
    .sort((left, right) => left.dueAt.localeCompare(right.dueAt));

  if (due.length === 0) {
    return (
      <p className="rounded-xl border border-line bg-surface p-4 font-serif text-base text-muted-foreground">
        No hay repasos pendientes para hoy. Vuelve cuando toque la próxima revisión o estudia una
        pregunta nueva.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {due.map((review) => {
        const question = byId.get(review.questionId);
        if (!question) return null;
        return (
          <li key={review.questionId} className="rounded-xl border border-line bg-surface p-4">
            <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-gold">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              Repaso pendiente
            </p>
            <p className="mt-1 font-serif text-base leading-snug text-foreground">
              {question.prompt}
            </p>
            <p className="mt-1 font-mono text-[10px] text-muted-foreground">
              {question.docName} · {question.conceptLabel}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
