import { describe, expect, it } from "vitest";

import type { RagDocument } from "@/lib/rag";
import { sectionizeDocument } from "@/lib/semantics/sectioner";
import {
  sectionizeDocumentInWorker,
  sectionizeDocumentWithFallback,
} from "@/lib/semantics/sectioner-client";

function documentWith(text: string): RagDocument {
  return {
    id: "doc-prueba",
    name: "prueba.txt",
    kind: "texto",
    size: text.length,
    chars: text.length,
    addedAt: new Date("2026-12-16T00:00:00.000Z").toISOString(),
    active: true,
    chunks: [{ id: "chunk-1", docId: "doc-prueba", docName: "prueba.txt", index: 0, text }],
  };
}

describe("seccionado con respaldo", () => {
  it("usa el respaldo síncrono cuando no hay Worker", async () => {
    const document = documentWith(`${"Una idea con su razón. ".repeat(2_000)}`);
    const now = new Date("2026-12-16T00:00:00.000Z");
    const expected = sectionizeDocument(document, now);
    expect(sectionizeDocumentWithFallback(document, now)).toEqual(expected);
    await expect(sectionizeDocumentInWorker(document, now)).resolves.toEqual(expected);
  });

  it("no pierde el texto al seccionar", async () => {
    const document = documentWith(`${"Frase de prueba. ".repeat(1_500)}`);
    const sections = await sectionizeDocumentInWorker(document);
    expect(sections.length).toBeGreaterThan(0);
    expect(sections.map((section) => section.text).join(" ")).toContain("Frase de prueba");
  });
});
