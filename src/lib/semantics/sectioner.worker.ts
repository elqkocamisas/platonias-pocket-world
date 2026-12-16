import type { RagDocument } from "@/lib/rag";

import { sectionizeDocument } from "./sectioner";
import type { DocumentSection } from "./types";

type Request = { document: RagDocument; now: string };

type Response =
  | { ok: true; sections: DocumentSection[] }
  | { ok: false; message: string };

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<Request>) => void) | null;
  postMessage: (value: Response) => void;
};

scope.onmessage = (event) => {
  try {
    const sections = sectionizeDocument(event.data.document, new Date(event.data.now));
    scope.postMessage({ ok: true, sections });
  } catch (error) {
    scope.postMessage({
      ok: false,
      message: error instanceof Error ? error.message : "No se pudo seccionar el documento.",
    });
  }
};
