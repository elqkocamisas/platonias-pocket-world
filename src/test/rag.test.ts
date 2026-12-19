import { describe, expect, it } from "vitest";

import { RESPUESTAS_CRITICAS, DISCIPLINAS } from "@/lib/lagrange";
import {
  buildIndex,
  chunkText,
  composeFromSource,
  composeCriticalDialogue,
  corpusStats,
  extractQuote,
  normalizeText,
  retrieve,
  tokenize,
  type RagDocument,
} from "@/lib/rag";
import { detectKind, extractTextFromFile, isSupportedFile, stripMarkup } from "@/lib/rag-files";

function makeDocument(id: string, name: string, text: string, active = true): RagDocument {
  const chunks = chunkText(text).map((piece, index) => ({
    id: `${id}:${index}`,
    docId: id,
    docName: name,
    index,
    text: piece,
  }));

  return {
    id,
    name,
    kind: "texto",
    size: text.length,
    chars: text.length,
    addedAt: "2026-01-01T00:00:00.000Z",
    active,
    chunks,
  };
}

const MIEDO = makeDocument(
  "doc-miedo",
  "Sobre el miedo",
  `El miedo a la autoridad organiza la obediencia. Quien teme el castigo obedece sin preguntar.
  La legitimidad se construye cuando el poder parece natural. El silencio protege al que obedece.

  ¿A quién beneficia que el miedo se presente como prudencia? La pregunta incomoda porque
  revela que la obediencia no es una elección libre, sino una respuesta aprendida.`,
);

const LIBERTAD = makeDocument(
  "doc-libertad",
  "Sobre la libertad",
  `La libertad exige valentía y responsabilidad. La autonomía se conquista en conflicto con
  las normas heredadas. Una persona libre no confunde obediencia con virtud.

  La responsabilidad distribuye la culpa de otra manera: no todo lo que ocurre es culpa
  individual, pero tampoco todo es obra del destino.`,
);

describe("RAG local", () => {
  it("normaliza espacios y saltos de línea sin perder párrafos", () => {
    expect(normalizeText("  hola\r\n\r\n\r\n  mundo  ")).toBe("hola\n\nmundo");
  });

  it("tokeniza sin acentos y descarta palabras vacías", () => {
    expect(tokenize("El MIEDO a la autoridad, según Platón")).toEqual([
      "miedo",
      "autoridad",
      "platon",
    ]);
  });

  it("fragmenta textos largos en pasajes acotados y conserva el final", () => {
    const text = Array.from(
      { length: 40 },
      (_, index) => `La frase ${index} examina el poder y la obediencia con detalle.`,
    ).join(" ");

    const chunks = chunkText(text, { maxChars: 300, overlapChars: 60 });

    expect(chunks.length).toBeGreaterThan(2);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(300);
    }
    expect(chunks.at(-1)).toContain("La frase 39");
  });

  it("recupera el fragmento que responde a la consulta", () => {
    const index = buildIndex([MIEDO, LIBERTAD]);
    const hits = retrieve(index, "miedo castigo obediencia");

    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]?.chunk.docId).toBe("doc-miedo");
    expect(hits[0]?.score).toBeGreaterThan(0);
  });

  it("encuentra variantes por prefijo sin stemming agresivo", () => {
    const index = buildIndex([MIEDO, LIBERTAD]);
    const hits = retrieve(index, "obedec");

    expect(hits[0]?.chunk.docId).toBe("doc-miedo");
  });

  it("excluye documentos inactivos y limita fragmentos por documento", () => {
    const index = buildIndex([{ ...MIEDO, active: false }, LIBERTAD]);
    const hits = retrieve(index, "miedo castigo obediencia");

    expect(hits.some((hit) => hit.chunk.docId === "doc-miedo")).toBe(false);
    expect(retrieve(index, "libertad autonomía")[0]?.chunk.docId).toBe("doc-libertad");
  });

  it("diversifica los resultados entre documentos", () => {
    const largo = makeDocument(
      "doc-largo",
      "Poder extenso",
      Array.from(
        { length: 30 },
        (_, index) => `El poder se ejerce de la forma ${index} y produce obediencia.`,
      ).join(" "),
    );
    const corto = makeDocument(
      "doc-corto",
      "Poder breve",
      "El poder también produce obediencia cuando nadie lo cuestiona.",
    );
    const index = buildIndex([largo, corto]);
    const hits = retrieve(index, "poder obediencia", { limit: 4, perDocument: 1 });

    expect(hits).toHaveLength(2);
    expect(new Set(hits.map((hit) => hit.chunk.docId)).size).toBe(2);
  });

  it("extrae la frase más relacionada como cita", () => {
    const quote = extractQuote(
      "La libertad es una práctica. La obediencia aprende a llamarse prudencia.",
      "obediencia prudencia",
    );

    expect(quote).toContain("obediencia");
    expect(quote).toContain("prudencia");
  });

  it("construye una pregunta fundamentada y cita los pasajes", () => {
    const disciplina = DISCIPLINAS[0];
    expect(disciplina).toBeDefined();
    if (!disciplina) return;

    const index = buildIndex([MIEDO]);
    const hits = retrieve(index, "miedo castigo obediencia");
    const result = composeCriticalDialogue(
      "El miedo es solo prudencia",
      disciplina,
      hits,
      0,
      undefined,
    );

    expect(result.texto).toContain("Sobre el miedo");
    expect(result.texto).toContain("«");
    expect(result.texto).not.toContain(".”.");
    expect(result.citas.length).toBeGreaterThan(0);
    expect(result.citas[0]?.docName).toBe("Sobre el miedo");
    expect(result.citas[0]?.quote.length).toBeGreaterThan(10);
  });

  it("puntúa la afirmación del usuario sin duplicar el punto", () => {
    const disciplina = DISCIPLINAS[0];
    expect(disciplina).toBeDefined();
    if (!disciplina) return;

    const index = buildIndex([MIEDO]);
    const hits = retrieve(index, "miedo castigo obediencia");
    const result = composeCriticalDialogue("El miedo es solo prudencia.", disciplina, hits, 0);

    expect(result.texto).toContain("“El miedo es solo prudencia.”");
    expect(result.texto).not.toContain(".”.");
  });

  it("cae en una pregunta crítica general cuando no hay fuentes", () => {
    const disciplina = DISCIPLINAS[0];
    expect(disciplina).toBeDefined();
    if (!disciplina) return;

    const result = composeCriticalDialogue("No tengo fuentes", disciplina, [], 0);

    expect(RESPUESTAS_CRITICAS).toContain(result.texto);
    expect(result.citas).toHaveLength(0);
  });

  it("provoca una pregunta a partir de un fragmento concreto", () => {
    const disciplina = DISCIPLINAS[0];
    const chunk = MIEDO.chunks[0];
    expect(disciplina).toBeDefined();
    expect(chunk).toBeDefined();
    if (!disciplina || !chunk) return;

    const result = composeFromSource(chunk, disciplina, 0);

    expect(result.texto).toContain("Sobre el miedo");
    expect(result.citas[0]?.docId).toBe("doc-miedo");
  });

  it("conserva el signo de interrogación al citar una pregunta", () => {
    const disciplina = DISCIPLINAS[0];
    const chunk = makeDocument(
      "doc-pregunta",
      "Preguntas",
      "¿Quién gana con tu silencio? La respuesta incomoda.",
    ).chunks[0];
    expect(disciplina).toBeDefined();
    expect(chunk).toBeDefined();
    if (!disciplina || !chunk) return;

    const result = composeFromSource(chunk, disciplina, 0);

    expect(result.texto).toContain("silencio?”");
    expect(result.texto).not.toContain("?”.");
  });

  it("resume solo las fuentes activas", () => {
    const stats = corpusStats([MIEDO, { ...LIBERTAD, active: false }]);

    expect(stats.documents).toBe(2);
    expect(stats.activeDocuments).toBe(1);
    expect(stats.chunks).toBe(MIEDO.chunks.length);
  });
});

describe("Extracción de fuentes", () => {
  it("reconoce los formatos admitidos", () => {
    expect(detectKind("ensayo.pdf")).toBe("pdf");
    expect(detectKind("notas.md")).toBe("texto");
    expect(detectKind("datos.json")).toBe("json");
    expect(detectKind("pagina.html")).toBe("html");
    expect(isSupportedFile("ensayo.pdf")).toBe(true);
    expect(isSupportedFile("ensayo.docx")).toBe(false);
  });

  it("limpia etiquetas y entidades al leer HTML", () => {
    const text = stripMarkup(
      "<html><script>alert('x')</script><style>p{}</style><p>Miedo &amp; poder</p><p>Obediencia</p></html>",
    );

    expect(text).toContain("Miedo & poder");
    expect(text).toContain("Obediencia");
    expect(text).not.toContain("alert");
    expect(text).not.toContain("<p>");
  });

  it("no falla con entidades numéricas fuera de rango", () => {
    const text = stripMarkup("<p>Miedo &#x110000; poder &amp; obediencia &#999999999;</p>");

    expect(text).toContain("Miedo");
    expect(text).toContain("&");
    expect(text).toContain("obediencia");
  });

  it("extrae el texto de un archivo de texto", async () => {
    const file = new File(["El miedo organiza la obediencia."], "notas.md", {
      type: "text/markdown",
    });

    await expect(extractTextFromFile(file)).resolves.toContain("obediencia");
  });

  it("extrae los valores de un archivo JSON", async () => {
    const file = new File(
      [JSON.stringify({ miedo: "El castigo produce obediencia.", autor: "Lagrange" })],
      "datos.json",
      { type: "application/json" },
    );

    const text = await extractTextFromFile(file);
    expect(text).toContain("El castigo produce obediencia.");
    expect(text).toContain("Lagrange");
  });

  it("rechaza archivos que no puede leer", async () => {
    const file = new File(["contenido"], "ensayo.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });

    await expect(extractTextFromFile(file)).rejects.toThrow("Formato no admitido");
  });
});
