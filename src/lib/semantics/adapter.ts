import type { StudyQuestion } from "@/lib/academy/types";
import { tokenize } from "@/lib/rag";

import type { SemanticQuestion } from "./types";

export type SemanticStudyQuestion = StudyQuestion & { engine: "semantic" };

export function toStudyQuestion(question: SemanticQuestion): SemanticStudyQuestion {
  const referenceTerms = [
    ...new Set([...tokenize(question.answer), ...tokenize(question.citation.quote)]),
  ].slice(0, 10);

  return {
    id: question.id,
    conceptId: question.conceptId,
    conceptLabel: question.conceptLabel,
    docId: question.docId,
    docName: question.citation.docName,
    prompt: question.prompt,
    citation: question.citation,
    referenceTerms,
    sourceChunkId: question.sourceChunkId,
    createdAt: question.createdAt,
    engine: "semantic",
  };
}
