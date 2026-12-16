import { tokenize } from "@/lib/rag";

import type { AnswerEvaluation, StudyQuestion, Verdict } from "./types";

function unique(values: readonly string[]): string[] {
  return [...new Set(values)];
}

function termsMatch(left: string, right: string): boolean {
  if (left === right) return true;
  if (left.length >= 4 && right.startsWith(left)) return true;
  if (right.length >= 4 && left.startsWith(right)) return true;
  return false;
}

function round(value: number): number {
  return Number(value.toFixed(2));
}

export function evaluateAnswer(answer: string, question: StudyQuestion): AnswerEvaluation {
  const clean = answer.trim();
  const referenceTerms = unique(question.referenceTerms.flatMap((term) => tokenize(term)));
  const answerTerms = unique(tokenize(clean));

  if (clean.length === 0) {
    return {
      verdict: "incorrect",
      score: 0,
      reasoning:
        "No hay respuesta que evaluar. Escribe una frase con tu interpretación del pasaje.",
      matchedTerms: [],
      missingTerms: referenceTerms,
      coverage: 0,
      overlap: 0,
    };
  }

  const matchedTerms = referenceTerms.filter((term) =>
    answerTerms.some((candidate) => termsMatch(term, candidate)),
  );
  const missingTerms = referenceTerms.filter((term) => !matchedTerms.includes(term));
  const coverage = referenceTerms.length > 0 ? matchedTerms.length / referenceTerms.length : 0;

  const citationTerms = unique(tokenize(question.citation.quote));
  const shared = answerTerms.filter((term) =>
    citationTerms.some((candidate) => termsMatch(term, candidate)),
  );
  const union = unique([...answerTerms, ...citationTerms]);
  const overlap = union.length > 0 ? shared.length / union.length : 0;
  const score = round(coverage * 0.7 + overlap * 0.3);

  let verdict: Verdict = "incorrect";
  if (coverage >= 0.55 && score >= 0.4) verdict = "correct";
  else if (coverage >= 0.25 || overlap >= 0.12) verdict = "partial";

  const reasoningParts = [
    `Cubres ${matchedTerms.length} de ${referenceTerms.length} términos clave (${Math.round(
      coverage * 100,
    )}%).`,
    `El solapamiento léxico con la cita es del ${Math.round(overlap * 100)}%.`,
  ];
  if (missingTerms.length > 0) {
    reasoningParts.push(`Quedan fuera: ${missingTerms.slice(0, 4).join(", ")}.`);
  } else {
    reasoningParts.push("Tu respuesta recoge los términos centrales del pasaje.");
  }

  return {
    verdict,
    score,
    reasoning: reasoningParts.join(" "),
    matchedTerms,
    missingTerms,
    coverage: round(coverage),
    overlap: round(overlap),
  };
}
