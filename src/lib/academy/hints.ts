import { tokenize } from "@/lib/rag";

import type { Hint, StudyQuestion } from "./types";

const META_TERMS = new Set([
  "afirmacion",
  "cita",
  "concepto",
  "documento",
  "elemento",
  "frase",
  "fuente",
  "idea",
  "leer",
  "palabra",
  "parte",
  "pasaje",
  "pensar",
  "pregunta",
  "relacion",
  "respuesta",
  "revisar",
  "texto",
]);

const CANDIDATES: readonly [string, string, string] = [
  "Vuelve al pasaje y pregúntate quién o qué ocupa el lugar del sujeto.",
  "Busca una relación de causa, condición o consecuencia entre dos ideas del fragmento.",
  "Revisa qué parte de tu respuesta no está respaldada por la cita.",
];

const FALLBACKS: readonly [string, string, string] = [
  "Vuelve a leer el fragmento con calma.",
  "Piensa en la relación entre sus partes.",
  "Revisa tu respuesta y busca apoyo en el texto.",
];

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function findHintLeaks(hints: readonly Hint[], question: StudyQuestion): string[] {
  const answerTerms = [
    ...new Set(question.referenceTerms.flatMap((term) => tokenize(term))),
  ].filter((term) => !META_TERMS.has(term));
  const citation = normalizeForMatch(question.citation.quote);
  const leaks: string[] = [];

  for (const hint of hints) {
    const normalized = normalizeForMatch(hint.text);
    for (const term of answerTerms) {
      if (normalized.includes(term)) leaks.push(term);
    }
    if (citation.length >= 20 && normalized.includes(citation.slice(0, 24))) {
      leaks.push("cita textual");
    }
  }

  return [...new Set(leaks)];
}

export function assertHintsDoNotRevealAnswer(
  hints: readonly Hint[],
  question: StudyQuestion,
): void {
  const leaks = findHintLeaks(hints, question);
  if (leaks.length > 0) {
    throw new Error(`Las pistas revelan la respuesta: ${leaks.join(", ")}`);
  }
}

export function buildHints(question: StudyQuestion): readonly [Hint, Hint, Hint] {
  const texts = CANDIDATES.map((candidate, index) => {
    const hint: Hint = { level: (index + 1) as 1 | 2 | 3, text: candidate };
    return findHintLeaks([hint], question).length === 0
      ? candidate
      : (FALLBACKS[index] ?? FALLBACKS[0]);
  });

  const hints: readonly [Hint, Hint, Hint] = [
    { level: 1, text: texts[0] ?? CANDIDATES[0] },
    { level: 2, text: texts[1] ?? CANDIDATES[1] },
    { level: 3, text: texts[2] ?? CANDIDATES[2] },
  ];

  assertHintsDoNotRevealAnswer(hints, question);
  return hints;
}
