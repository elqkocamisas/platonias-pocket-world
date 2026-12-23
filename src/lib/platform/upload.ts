import { useServerFn } from "@tanstack/react-start";
import { useCallback } from "react";

import { supabase } from "@/integrations/supabase/client";
import type { RagDocument } from "@/lib/rag";
import { sectionizeDocumentInWorker } from "@/lib/semantics/sectioner-client";
import {
  completeSourceUpload,
  createSourceUpload,
  failPlatformSource,
  processPlatformDocument,
  retryPlatformSource,
} from "@/lib/platform.functions";
import type { SourceStatus, UploadTicket } from "./types";
import { usePlatform } from "./use-platform";

const MAX_PROCESS_STEPS = 40;

function mimeFor(file: File): string {
  if (file.type) return file.type;
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return "application/pdf";
  if (name.endsWith(".md") || name.endsWith(".markdown")) return "text/markdown";
  if (name.endsWith(".csv")) return "text/csv";
  if (name.endsWith(".json")) return "application/json";
  if (name.endsWith(".html") || name.endsWith(".htm")) return "text/html";
  return "text/plain";
}

async function sha256Hex(value: ArrayBuffer | string): Promise<string> {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : new Uint8Array(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function processUntilDone(
  processDocument: (input: { data: { documentId: string } }) => Promise<{
    done: boolean;
    status: SourceStatus;
    error?: string;
  }>,
  documentId: string,
): Promise<{ status: SourceStatus; error?: string }> {
  let last: { done: boolean; status: SourceStatus; error?: string } = {
    done: false,
    status: "queued",
  };
  for (let step = 0; step < MAX_PROCESS_STEPS; step += 1) {
    last = await processDocument({ data: { documentId } });
    if (last.done) return { status: last.status, ...(last.error ? { error: last.error } : {}) };
    if (last.error) return { status: last.status, error: last.error };
  }
  return { status: last.status, error: "El análisis sigue en curso. Se reanudará al volver." };
}

export type PlatformUploadResult = {
  documentId: string;
  status: SourceStatus;
  duplicate: boolean;
  error?: string;
};

export function usePlatformUploader() {
  const platform = usePlatform();
  const createUpload = useServerFn(createSourceUpload);
  const completeUpload = useServerFn(completeSourceUpload);
  const processDocument = useServerFn(processPlatformDocument);
  const failSource = useServerFn(failPlatformSource);
  const retrySource = useServerFn(retryPlatformSource);

  const uploadDocument = useCallback(
    async (document: RagDocument, file: File): Promise<PlatformUploadResult> => {
      if (!platform.ready || !platform.tenant) {
        throw new Error("Tu cuenta no está asignada a un centro de la plataforma.");
      }

      const mimeType = mimeFor(file);
      const sha256 = await sha256Hex(await file.arrayBuffer());
      const ticket: UploadTicket = await createUpload({
        data: {
          tenantId: platform.tenant.id,
          name: file.name,
          mimeType,
          sizeBytes: file.size,
          sha256,
        },
      });

      const canReplace =
        ticket.duplicate &&
        Boolean(ticket.path) &&
        Boolean(ticket.token) &&
        (ticket.status === "uploading" ||
          ticket.status === "failed" ||
          ticket.status === "rejected");

      if (ticket.duplicate && !canReplace) {
        const processed = await processUntilDone(processDocument, ticket.documentId);
        return {
          documentId: ticket.documentId,
          status: processed.status,
          duplicate: true,
          ...(processed.error ? { error: processed.error } : {}),
        };
      }

      try {
        const { error: storageError } = await supabase.storage
          .from("sources")
          .uploadToSignedUrl(ticket.path, ticket.token, file, {
            contentType: mimeType,
            upsert: true,
          });
        if (storageError) throw new Error("No se pudo subir el archivo al centro.");

        const sections = await sectionizeDocumentInWorker(document);
        if (sections.length === 0) throw new Error("No se pudieron extraer tramos de la fuente.");
        const payload = await Promise.all(
          sections.slice(0, 60).map(async (section, index) => ({
            index,
            ...(section.heading ? { heading: section.heading } : {}),
            text: section.text,
            hash: await sha256Hex(section.text),
          })),
        );

        await completeUpload({
          data: {
            documentId: ticket.documentId,
            sections: payload,
            charCount: document.chars,
          },
        });

        const processed = await processUntilDone(processDocument, ticket.documentId);
        return {
          documentId: ticket.documentId,
          status: processed.status,
          duplicate: false,
          ...(processed.error ? { error: processed.error } : {}),
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : "La subida no se completó.";
        await failSource({ data: { documentId: ticket.documentId, message } }).catch(
          () => undefined,
        );
        throw error;
      }
    },
    [completeUpload, createUpload, failSource, platform.ready, platform.tenant, processDocument],
  );

  const retryDocument = useCallback(
    async (documentId: string): Promise<PlatformUploadResult> => {
      await retrySource({ data: { documentId } });
      const processed = await processUntilDone(processDocument, documentId);
      return {
        documentId,
        status: processed.status,
        duplicate: false,
        ...(processed.error ? { error: processed.error } : {}),
      };
    },
    [processDocument, retrySource],
  );

  const resumeDocument = useCallback(
    async (documentId: string): Promise<PlatformUploadResult> => {
      const processed = await processUntilDone(processDocument, documentId);
      return {
        documentId,
        status: processed.status,
        duplicate: false,
        ...(processed.error ? { error: processed.error } : {}),
      };
    },
    [processDocument],
  );

  return { uploadDocument, retryDocument, resumeDocument };
}
