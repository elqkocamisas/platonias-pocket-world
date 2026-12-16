import { describe, expect, it } from "vitest";

import { chunkText, type RagDocument } from "@/lib/rag";
import { estimateSections, sectionizeDocument } from "@/lib/semantics/sectioner";

function longDocument(pages = 60): RagDocument {
  const text = Array.from({ length: pages }, (_, page) => {
    const paragraphs = Array.from(
      { length: 14 },
      (_, index) =>
        `La idea ${index + 1} de la página ${page + 1} sostiene que la autoridad organiza la obediencia cuando el miedo impide preguntar. Esta consecuencia se repite en cada ejemplo del pasaje ${page + 1}.`,
    );
    return `# Capítulo ${page + 1}\n\nPágina ${page + 1}\n\n${paragraphs.join("\n\n")}`;
  }).join("\n\n");
  const chunks = chunkText(text).map((piece, index) => ({
    id: `doc-largo:${index}`,
    docId: "doc-largo",
    docName: "Documento largo",
    index,
    text: piece,
  }));
  return {
    id: "doc-largo",
    name: "Documento largo",
    kind: "texto",
    size: text.length,
    chars: text.length,
    addedAt: "2026-01-01T00:00:00.000Z",
    active: true,
    chunks,
  };
}

describe("semántica: seccionado", () => {
  it("divide un documento de 50+ páginas en tramos de 8.000 a 10.000 caracteres", () => {
    const document = longDocument(60);
    const sections = sectionizeDocument(document, new Date("2026-01-01T00:00:00.000Z"));

    expect(sections.length).toBeGreaterThan(5);
    expect(sections.every((section) => section.charCount <= 10_000)).toBe(true);
    for (const section of sections.slice(0, -1)) {
      expect(section.charCount).toBeGreaterThanOrEqual(8_000);
    }
    expect(sections.every((section) => section.startChunkId !== null)).toBe(true);
    expect(sections.every((section) => section.endChunkId !== null)).toBe(true);
    expect(estimateSections(document)).toBe(sections.length);
  });

  it("conserva el texto y no inventa contenido al unir chunks solapados", () => {
    const document = longDocument(12);
    const sections = sectionizeDocument(document);
    const joined = sections.map((section) => section.text).join("\n\n");
    const source = document.chunks.map((chunk) => chunk.text).join("\n\n");
    expect(joined.length).toBeGreaterThan(source.length * 0.8);
    expect(joined).toContain("La idea 1 de la página 1");
    expect(joined).toContain("La idea 14 de la página 12");
  });
});
