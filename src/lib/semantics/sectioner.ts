import { normalizeText, type RagChunk, type RagDocument } from "@/lib/rag";

import { SECTION_MAX_CHARS, SECTION_MIN_CHARS, type DocumentSection } from "./types";

type ChunkSpan = {
  chunkId: string;
  start: number;
  end: number;
};

type MergedText = {
  text: string;
  spans: ChunkSpan[];
};

type Unit = {
  text: string;
  start: number;
  end: number;
  heading: boolean;
  pageBreak: boolean;
};

const HEADING =
  /^(?:#{1,6}\s+|\b(?:cap[ií]tulo|parte|secci[oó]n|tema|introducci[oó]n|conclusi[oó]n|ap[eé]ndice)\b)/i;
const PAGE_BREAK = /^(?:[-—=_]{3,}|p[aá]gina\s+\d+|page\s+\d+)$/i;

export function hashText(text: string): string {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function mergeChunks(chunks: readonly RagChunk[]): MergedText {
  let text = "";
  const spans: ChunkSpan[] = [];

  for (const chunk of chunks) {
    const piece = chunk.text.trim();
    if (!piece) continue;
    if (text.length === 0) {
      text = piece;
      spans.push({ chunkId: chunk.id, start: 0, end: piece.length });
      continue;
    }

    const maxOverlap = Math.min(600, text.length, piece.length);
    let overlap = 0;
    for (let size = maxOverlap; size >= 24; size -= 1) {
      if (text.endsWith(piece.slice(0, size))) {
        overlap = size;
        break;
      }
    }

    if (overlap === 0) text += "\n\n";
    const start = text.length - overlap;
    text += piece.slice(overlap);
    spans.push({ chunkId: chunk.id, start, end: text.length });
  }

  return { text, spans };
}

function splitLongParagraph(text: string, start: number): Unit[] {
  if (text.length <= SECTION_MAX_CHARS) {
    return [{ text, start, end: start + text.length, heading: false, pageBreak: false }];
  }

  const units: Unit[] = [];
  const sentences = text.match(/[^.!?…\n]+[.!?…]*/g) ?? [text];
  let offset = start;
  let buffer = "";
  let bufferStart = offset;

  const flush = () => {
    if (!buffer) return;
    units.push({
      text: buffer,
      start: bufferStart,
      end: bufferStart + buffer.length,
      heading: false,
      pageBreak: false,
    });
    buffer = "";
  };

  for (const sentence of sentences) {
    const clean = sentence.trim();
    if (!clean) {
      offset += sentence.length;
      continue;
    }
    if (buffer && buffer.length + clean.length + 1 > SECTION_MAX_CHARS) flush();
    if (!buffer) bufferStart = offset + sentence.indexOf(clean);
    buffer = buffer ? `${buffer} ${clean}` : clean;
    offset += sentence.length;
  }
  flush();

  if (units.length === 0) {
    for (let cursor = 0; cursor < text.length; cursor += SECTION_MAX_CHARS) {
      const piece = text.slice(cursor, cursor + SECTION_MAX_CHARS);
      units.push({
        text: piece,
        start: start + cursor,
        end: start + cursor + piece.length,
        heading: false,
        pageBreak: false,
      });
    }
  }

  return units;
}

function unitsFromText(text: string): Unit[] {
  const units: Unit[] = [];
  const paragraph = /\n{2,}/g;
  let cursor = 0;
  let match: RegExpExecArray | null;

  const addParagraph = (raw: string, start: number) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const offset = start + raw.indexOf(trimmed);
    if (PAGE_BREAK.test(trimmed)) {
      units.push({
        text: trimmed,
        start: offset,
        end: offset + trimmed.length,
        heading: false,
        pageBreak: true,
      });
      return;
    }
    const heading =
      HEADING.test(trimmed) ||
      (trimmed.length <= 120 &&
        trimmed.split(/\s+/).length <= 12 &&
        !/[.!?…]$/.test(trimmed) &&
        /^[A-ZÁÉÍÓÚÜÑ]/.test(trimmed));
    if (trimmed.length > SECTION_MAX_CHARS) {
      units.push(...splitLongParagraph(trimmed, offset));
      return;
    }
    units.push({
      text: trimmed,
      start: offset,
      end: offset + trimmed.length,
      heading,
      pageBreak: false,
    });
  };

  while ((match = paragraph.exec(text)) !== null) {
    addParagraph(text.slice(cursor, match.index), cursor);
    cursor = match.index + match[0].length;
  }
  addParagraph(text.slice(cursor), cursor);
  return units;
}

function chunksForRange(
  spans: readonly ChunkSpan[],
  start: number,
  end: number,
): { startChunkId: string | null; endChunkId: string | null } {
  const overlapping = spans.filter((span) => span.end > start && span.start < end);
  return {
    startChunkId: overlapping[0]?.chunkId ?? null,
    endChunkId: overlapping[overlapping.length - 1]?.chunkId ?? null,
  };
}

export function sectionizeDocument(document: RagDocument, now = new Date()): DocumentSection[] {
  const merged = mergeChunks(document.chunks);
  if (!merged.text.trim()) return [];

  const units = unitsFromText(merged.text);
  const sections: DocumentSection[] = [];
  let current: Unit[] = [];
  let currentChars = 0;
  let currentHeading: string | null = null;

  const flush = () => {
    if (current.length === 0) return;
    const first = current[0];
    const last = current[current.length - 1];
    if (!first || !last) return;
    const raw = merged.text.slice(first.start, last.end).trim();
    if (!raw) {
      current = [];
      currentChars = 0;
      currentHeading = null;
      return;
    }
    const start = first.start + merged.text.slice(first.start, last.end).indexOf(raw);
    const end = start + raw.length;
    const chunks = chunksForRange(merged.spans, start, end);
    const headingUnit = current.find((unit) => unit.heading);
    sections.push({
      id: `section:${document.id}:${sections.length}`,
      docId: document.id,
      docName: document.name,
      index: sections.length,
      heading: currentHeading ?? headingUnit?.text ?? null,
      text: normalizeText(raw),
      charCount: normalizeText(raw).length,
      ...chunks,
      hash: hashText(normalizeText(raw)),
      createdAt: now.toISOString(),
    });
    current = [];
    currentChars = 0;
    currentHeading = null;
  };

  for (const unit of units) {
    if (unit.pageBreak) {
      if (currentChars >= SECTION_MIN_CHARS) flush();
      continue;
    }
    if (currentHeading === null && unit.heading) currentHeading = unit.text;
    const projected = currentChars + unit.text.length + 1;
    if (
      current.length > 0 &&
      (projected > SECTION_MAX_CHARS || (currentChars >= SECTION_MIN_CHARS && unit.heading))
    ) {
      flush();
      if (unit.heading) currentHeading = unit.text;
    }
    current.push(unit);
    currentChars += unit.text.length + 1;
    if (currentChars >= SECTION_MAX_CHARS) flush();
  }
  flush();

  return sections;
}

export function estimateSections(document: RagDocument): number {
  return sectionizeDocument(document).length;
}
