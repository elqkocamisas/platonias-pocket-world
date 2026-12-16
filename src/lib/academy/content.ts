import type { RagDocument } from "@/lib/rag";

import { extractConcepts, type ExtractConceptsOptions } from "./concepts";
import { buildQuestions } from "./questions";
import type { Concept, StudyQuestion } from "./types";

export type AcademyContent = {
  concepts: Concept[];
  questions: StudyQuestion[];
};

export function deriveAcademyContent(
  documents: readonly RagDocument[],
  options: ExtractConceptsOptions = {},
): AcademyContent {
  const concepts: Concept[] = [];
  const questions: StudyQuestion[] = [];

  for (const document of documents) {
    if (!document.active || document.chunks.length === 0) continue;
    const documentConcepts = extractConcepts(document, options);
    concepts.push(...documentConcepts);
    questions.push(...buildQuestions(document, documentConcepts, options));
  }

  return { concepts, questions };
}
