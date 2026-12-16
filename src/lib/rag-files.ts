import type { RagFileKind } from "./rag";

export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_DOC_CHARS = 600_000;
export const ACCEPTED_EXTENSIONS = [
  "pdf",
  "txt",
  "md",
  "markdown",
  "csv",
  "tsv",
  "json",
  "html",
  "htm",
  "xml",
] as const;

export const ACCEPT_ATTRIBUTE = ACCEPTED_EXTENSIONS.map((extension) => `.${extension}`).join(",");
export const ACCEPTED_LABEL = "PDF, TXT, MD, CSV, JSON o HTML";

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  laquo: "«",
  raquo: "»",
  ldquo: "“",
  rdquo: "”",
  lsquo: "‘",
  rsquo: "’",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
    const codePoint = (code: number) =>
      Number.isInteger(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;

    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      return codePoint(Number.parseInt(entity.slice(2), 16));
    }
    if (entity.startsWith("#")) {
      return codePoint(Number.parseInt(entity.slice(1), 10));
    }
    return ENTITIES[entity.toLowerCase()] ?? match;
  });
}

export function stripMarkup(html: string): string {
  return decodeEntities(
    html
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<(?:br|\/p|\/div|\/li|\/h[1-6]|\/tr)[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  );
}

function extractJsonStrings(raw: string): string {
  try {
    const parsed: unknown = JSON.parse(raw);
    const strings: string[] = [];

    const visit = (value: unknown) => {
      if (typeof value === "string") {
        strings.push(value);
      } else if (Array.isArray(value)) {
        value.forEach(visit);
      } else if (value && typeof value === "object") {
        Object.values(value).forEach(visit);
      }
    };

    visit(parsed);
    return strings.join("\n\n");
  } catch {
    return raw;
  }
}

function extensionOf(name: string): string {
  const parts = name.toLowerCase().split(".");
  return parts.length > 1 ? (parts.at(-1) ?? "") : "";
}

export function detectKind(name: string): RagFileKind {
  const extension = extensionOf(name);
  if (extension === "pdf") return "pdf";
  if (extension === "html" || extension === "htm" || extension === "xml") return "html";
  if (extension === "json") return "json";
  return "texto";
}

export function isSupportedFile(name: string): boolean {
  return (ACCEPTED_EXTENSIONS as readonly string[]).includes(extensionOf(name));
}

function readArrayBuffer(file: File): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === "function") return file.arrayBuffer();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) resolve(reader.result);
      else reject(new Error("No se pudo leer el archivo."));
    };
    reader.onerror = () => reject(reader.error ?? new Error("No se pudo leer el archivo."));
    reader.readAsArrayBuffer(file);
  });
}

async function extractPdf(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const workerModule = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;

  const data = new Uint8Array(await readArrayBuffer(file));
  const pdf = await pdfjs.getDocument({ data }).promise;

  try {
    const pageCount = Math.min(pdf.numPages, 400);
    const pages: string[] = [];

    for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      try {
        const content = await page.getTextContent();
        let text = "";

        for (const item of content.items) {
          if (!("str" in item)) continue;
          text += item.str;
          text += item.hasEOL ? "\n" : " ";
        }

        pages.push(text.trim());
      } finally {
        page.cleanup();
      }
    }

    const extracted = pages.filter(Boolean).join("\n\n");
    if (extracted.replace(/\s/g, "").length < 20) {
      throw new Error(
        "El PDF no contiene texto seleccionable. Si es un documento escaneado, necesita OCR antes de subirlo.",
      );
    }
    return extracted;
  } finally {
    await pdf.destroy();
  }
}

function readText(file: File): Promise<string> {
  if (typeof file.text === "function") return file.text();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(reader.error ?? new Error("No se pudo leer el archivo."));
    reader.readAsText(file);
  });
}

export async function extractTextFromFile(file: File): Promise<string> {
  if (!isSupportedFile(file.name)) {
    throw new Error(`Formato no admitido. Sube un archivo ${ACCEPTED_LABEL.toLowerCase()}.`);
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("El archivo supera los 20 MB. Divídelo o sube una versión más ligera.");
  }
  if (file.size === 0) {
    throw new Error("El archivo está vacío.");
  }

  const kind = detectKind(file.name);

  if (kind === "pdf") return extractPdf(file);

  const raw = await readText(file);
  if (kind === "html") return stripMarkup(raw);
  if (kind === "json") return extractJsonStrings(raw);
  return raw.replace(/^\uFEFF/, "");
}
