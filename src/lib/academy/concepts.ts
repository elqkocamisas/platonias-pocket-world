import { normalizeText, tokenize, type RagChunk, type RagDocument } from "@/lib/rag";

import type { Concept } from "./types";

export type ExtractConceptsOptions = {
  maxConcepts?: number;
  now?: string;
};

const HEADING_MARKER = /(?:^|\s)#{1,6}\s+/g;
const MAX_LABEL_CHARS = 90;

const SENTENCE_STARTERS = new Set([
  "aquel",
  "aquella",
  "aquellos",
  "aquellas",
  "como",
  "con",
  "cuando",
  "de",
  "del",
  "desde",
  "donde",
  "el",
  "en",
  "entre",
  "era",
  "es",
  "esa",
  "ese",
  "eso",
  "esta",
  "este",
  "estos",
  "estas",
  "fue",
  "hay",
  "la",
  "las",
  "los",
  "mientras",
  "no",
  "para",
  "pero",
  "por",
  "que",
  "quien",
  "quienes",
  "se",
  "si",
  "sin",
  "sobre",
  "son",
  "su",
  "sus",
  "todo",
  "toda",
  "todos",
  "todas",
  "un",
  "una",
  "unos",
  "unas",
]);

function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function slugify(value: string): string {
  return normalizeKey(value).replace(/\s+/g, "-").slice(0, 64);
}

function topTerms(text: string, limit: number): string[] {
  const counts = new Map<string, number>();
  for (const term of tokenize(text)) counts.set(term, (counts.get(term) ?? 0) + 1);
  return [...counts.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0], "es"))
    .slice(0, limit)
    .map(([term]) => term);
}

function cleanLabel(value: string): string {
  return normalizeText(value).replace(/\s+/g, " ").trim().slice(0, MAX_LABEL_CHARS);
}

function cleanPassage(value: string): string {
  return normalizeText(value).replace(/\s+/g, " ").trim();
}

function titleCase(value: string): string {
  return value.length === 0 ? value : `${value[0]?.toUpperCase() ?? ""}${value.slice(1)}`;
}

function headingLabel(raw: string): { label: string; body: string } {
  const words = raw.trim().split(/\s+/);
  const titleWords: string[] = [];

  for (let index = 0; index < words.length && index < 14; index += 1) {
    const word = words[index] ?? "";
    const bare = word.toLowerCase().replace(/[^a-záéíóúüñ]/g, "");
    const previous = words[index - 1] ?? "";
    const previousIsCapitalized = /^[A-ZÁÉÍÓÚÜÑ]/.test(previous);
    const startsSentence = SENTENCE_STARTERS.has(bare) && /^[A-ZÁÉÍÓÚÜÑ]/.test(word);

    if (startsSentence && (index >= 2 || (index === 1 && previousIsCapitalized))) break;
    titleWords.push(word);
    if (/[.!?…]$/.test(word)) break;
  }

  const label = cleanLabel(titleWords.join(" "));
  const body = cleanPassage(raw.slice(label.length));
  return { label, body: body || cleanPassage(raw) };
}

function sectionsForChunk(chunk: RagChunk): Array<{ label: string; body: string }> {
  const markers = [...chunk.text.matchAll(HEADING_MARKER)];
  if (markers.length === 0) return [];

  const sections: Array<{ label: string; body: string }> = [];
  for (let index = 0; index < markers.length; index += 1) {
    const marker = markers[index];
    if (marker?.index === undefined) continue;
    const start = marker.index + marker[0].length;
    const next = markers[index + 1]?.index ?? chunk.text.length;
    const raw = chunk.text.slice(start, next).trim();
    const { label, body } = headingLabel(raw);
    if (label.length >= 3) sections.push({ label, body });
  }

  return sections;
}

function keywordsFor(label: string, passage: string): string[] {
  return [...new Set([...tokenize(label), ...topTerms(passage, 8)])].slice(0, 10);
}

export function extractConcepts(
  document: RagDocument,
  options: ExtractConceptsOptions = {},
): Concept[] {
  const maxConcepts = Math.max(1, options.maxConcepts ?? 8);
  const createdAt = options.now ?? new Date().toISOString();
  const candidates = document.chunks.flatMap((chunk) => {
    const sections = sectionsForChunk(chunk);
    if (sections.length === 0) {
      return [{ label: titleCase(topTerms(chunk.text, 3).join(" · ")), body: chunk.text, chunk }];
    }
    return sections.map((section) => ({ ...section, chunk }));
  });

  const seen = new Set<string>();
  const concepts: Concept[] = [];

  for (const candidate of candidates) {
    const label = cleanLabel(candidate.label);
    const normalizedKey = normalizeKey(label);
    if (!normalizedKey || seen.has(normalizedKey)) continue;
    seen.add(normalizedKey);

    let id = `concept:${document.id}:${slugify(label) || concepts.length}`;
    if (concepts.some((concept) => concept.id === id)) id = `${id}-${concepts.length}`;

    concepts.push({
      id,
      docId: document.id,
      docName: document.name,
      label,
      normalizedKey,
      keywords: keywordsFor(label, candidate.body),
      passage: cleanPassage(candidate.body),
      chunkIds: [candidate.chunk.id],
      createdAt,
    });

    if (concepts.length >= maxConcepts) break;
  }

  return concepts;
}
