import type { AnswerEvaluation, Explanation, Reprompt, StudyQuestion } from "./types";

export const EXPLANATION_AFTER_FAILURES = 3;

export function shouldExplain(failures: number, threshold = EXPLANATION_AFTER_FAILURES): boolean {
  return failures >= threshold;
}

export function buildReprompt(question: StudyQuestion, evaluation: AnswerEvaluation): Reprompt {
  const focusTerms = evaluation.missingTerms.slice(0, 2);
  const text =
    focusTerms.length > 0
      ? "Tu respuesta deja fuera una de las ideas centrales del pasaje. ¿Cómo se relaciona con lo que afirma la cita?"
      : "Tu respuesta se acerca, pero no explica la relación central. ¿Qué consecuencia se sigue del pasaje?";

  return { text, focusTerms };
}

export function buildExplanation(question: StudyQuestion): Explanation {
  const terms = question.referenceTerms.slice(0, 4).join(", ");
  return {
    text: `La cita de «${question.docName}» dice: “${question.citation.quote}” La idea central es ${question.conceptLabel}. Una respuesta completa debía conectar ${terms}. No se trata de repetir la cita, sino de explicar esa relación con tus palabras.`,
    citation: question.citation,
  };
}
