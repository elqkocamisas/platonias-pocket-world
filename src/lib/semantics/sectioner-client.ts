import type { RagDocument } from "@/lib/rag";

import { sectionizeDocument } from "./sectioner";
import type { DocumentSection } from "./types";

type WorkerResponse =
  | { ok: true; sections: DocumentSection[] }
  | { ok: false; message: string };

const WORKER_TIMEOUT_MS = 8_000;

export function sectionizeDocumentWithFallback(
  document: RagDocument,
  now = new Date(),
): DocumentSection[] {
  return sectionizeDocument(document, now);
}

export async function sectionizeDocumentInWorker(
  document: RagDocument,
  now = new Date(),
): Promise<DocumentSection[]> {
  if (typeof Worker === "undefined") return sectionizeDocumentWithFallback(document, now);

  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./sectioner.worker.ts", import.meta.url), { type: "module" });
    } catch {
      resolve(sectionizeDocumentWithFallback(document, now));
      return;
    }

    let settled = false;
    const finish = (sections: DocumentSection[]) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      resolve(sections);
    };
    const fallback = () => finish(sectionizeDocumentWithFallback(document, now));
    const timer = setTimeout(fallback, WORKER_TIMEOUT_MS);

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      if (event.data?.ok) finish(event.data.sections);
      else fallback();
    };
    worker.onerror = fallback;
    worker.onmessageerror = fallback;

    try {
      worker.postMessage({ document, now: now.toISOString() });
    } catch {
      fallback();
    }
  });
}
