import {
  extractQuote,
  retrieve,
  tokenize,
  type RagCitation,
  type RagHit,
  type RagIndex,
} from "@/lib/rag";

import type { AcademyLesson } from "./types";

export type LessonGrounding = {
  terms: string[];
  source?: string | undefined;
  quote?: string | undefined;
};

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function lessonRetrievalQuery(lesson: AcademyLesson): string {
  return [lesson.title, lesson.focus, lesson.prompt, ...lesson.rubric].join(" ");
}

export function retrieveLessonContext(index: RagIndex, lesson: AcademyLesson, limit = 3): RagHit[] {
  return retrieve(index, lessonRetrievalQuery(lesson), { limit, perDocument: 2 });
}

export function citationsFromHits(hits: readonly RagHit[], lesson: AcademyLesson): RagCitation[] {
  const query = lessonRetrievalQuery(lesson);
  return hits.slice(0, 2).map((hit) => ({
    docId: hit.chunk.docId,
    docName: hit.chunk.docName,
    quote: extractQuote(hit.chunk.text, query),
    score: Number(hit.score.toFixed(2)),
  }));
}

export function groundingTermsFromHits(
  hits: readonly RagHit[],
  lesson: AcademyLesson,
  limit = 8,
): string[] {
  const rubric = new Set(lesson.rubric.map(normalize));
  const seen = new Set<string>();
  const terms: string[] = [];

  for (const hit of hits) {
    for (const term of tokenize(hit.chunk.text)) {
      if (rubric.has(term) || seen.has(term)) continue;
      seen.add(term);
      terms.push(term);
      if (terms.length >= limit) return terms;
    }
  }

  return terms;
}

export function groundingFromHits(hits: readonly RagHit[], lesson: AcademyLesson): LessonGrounding {
  const citations = citationsFromHits(hits, lesson);
  return {
    terms: groundingTermsFromHits(hits, lesson),
    source: citations[0]?.docName,
    quote: citations[0]?.quote,
  };
}

export function groundedLessonPrompt(
  lesson: AcademyLesson,
  citations: readonly RagCitation[],
): string {
  const citation = citations[0];
  if (!citation) return lesson.prompt;
  return `«${citation.docName}» dice: “${citation.quote}” ${lesson.prompt}`;
}
