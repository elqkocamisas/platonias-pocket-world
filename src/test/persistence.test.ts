import { IDBFactory } from "fake-indexeddb";
import { beforeEach, describe, expect, it } from "vitest";

import { evaluateAnswer } from "@/lib/academy";
import type { StudyQuestion } from "@/lib/academy/types";
import {
  clearAcademyData,
  loadAcademyData,
  resetAcademyStoreForTests,
  syncAcademyContent,
} from "@/lib/academy-store";
import { FakeLlmProvider } from "@/lib/llm/fake-provider";
import type { LlmGatewayRequest, LlmGatewayResponse } from "@/lib/llm/types";
import {
  buildIndex,
  chunkText,
  composeFromSource,
  retrieve,
  tokenize,
  type RagDocument,
} from "@/lib/rag";
import {
  listDocuments,
  removeDocumentWithData,
  resetRagStoreForTests,
  saveDocument,
} from "@/lib/rag-store";
import { FILOSOFIAS } from "@/lib/lagrange";
import { runSemanticDocument } from "@/lib/semantics/runner";
import { sectionizeDocument } from "@/lib/semantics/sectioner";
import {
  clearSemanticData,
  listSections,
  loadSemanticData,
  resetSemanticStoreForTests,
  saveSections,
} from "@/lib/semantics/store";

const SOURCE =
  "El miedo a la autoridad organiza la obediencia. Quien teme el castigo obedece sin preguntar y confunde la seguridad con la sumisión.";

function makeDocument(id = "doc-persistente"): RagDocument {
  const chunks = chunkText(SOURCE).map((text, index) => ({
    id: `${id}:${index}`,
    docId: id,
    docName: "Sobre el miedo",
    index,
    text,
  }));
  return {
    id,
    name: "Sobre el miedo",
    kind: "texto",
    size: SOURCE.length,
    chars: SOURCE.length,
    addedAt: "2026-01-01T00:00:00.000Z",
    active: true,
    chunks,
  };
}

function success(data: unknown): LlmGatewayResponse {
  return { ok: true, data: data as never, model: "fake", latencyMs: 1, promptVersion: "test" };
}

function providerFor(): FakeLlmProvider {
  return new FakeLlmProvider(async (request: LlmGatewayRequest) => {
    if (request.task === "concept-extraction") {
      return success({
        concepts: [
          {
            label: "Miedo y autoridad",
            definition: "El miedo convierte la obediencia en una respuesta automática.",
            keywords: ["miedo", "autoridad"],
            importance: 3,
            relations: [],
            citation: "El miedo a la autoridad organiza la obediencia.",
          },
        ],
      });
    }
    return success({
      questions: [
        {
          prompt: "¿Qué organiza el miedo según el pasaje?",
          answer: "La obediencia.",
          citation: "El miedo a la autoridad organiza la obediencia.",
        },
      ],
    });
  });
}

function seedCorpusRaw(document: RagDocument): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("lagrange-corpus", 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains("documents")) {
        database.createObjectStore("documents", { keyPath: "id" });
      }
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction("documents", "readwrite");
      transaction.objectStore("documents").put(document);
      transaction.oncomplete = () => {
        database.close();
        resolve();
      };
      transaction.onerror = () => reject(transaction.error);
    };
  });
}

beforeEach(() => {
  Object.defineProperty(globalThis, "indexedDB", {
    value: new IDBFactory(),
    configurable: true,
  });
  resetRagStoreForTests();
  resetAcademyStoreForTests();
  resetSemanticStoreForTests();
});

describe("persistencia real con IndexedDB", () => {
  it("abre las bases v1 con datos previos de corpus y academia", async () => {
    const document = makeDocument();
    await seedCorpusRaw(document);

    expect((await listDocuments()).map((item) => item.id)).toEqual([document.id]);

    await syncAcademyContent([document]);
    resetAcademyStoreForTests();
    const academy = await loadAcademyData();
    expect(academy.concepts.length).toBeGreaterThan(0);
    expect(academy.questions.length).toBeGreaterThan(0);
  });

  it("persiste la semántica y la reanuda después de reabrir la base", async () => {
    const document = makeDocument();
    const sections = sectionizeDocument(document);
    const first = await runSemanticDocument(document, sections, {
      provider: providerFor(),
      now: () => new Date("2026-12-16T10:00:00.000Z"),
    });
    expect(first.stoppedReason).toBe("done");

    resetSemanticStoreForTests();
    const stored = await loadSemanticData(document.id);
    expect(stored.sections).toHaveLength(sections.length);
    expect(stored.jobs.length).toBeGreaterThan(0);
    expect(stored.questions.length).toBeGreaterThan(0);
  });

  it("mantiene el tope diario entre ejecuciones", async () => {
    const document = makeDocument();
    const sections = sectionizeDocument(document);
    const provider = providerFor();
    const now = () => new Date("2026-12-16T10:00:00.000Z");

    const first = await runSemanticDocument(document, sections, { provider, now, dailyCap: 1 });
    expect(first.calls).toBe(1);
    expect(first.stoppedReason).toBe("cap");

    resetSemanticStoreForTests();
    const second = await runSemanticDocument(document, sections, { provider, now, dailyCap: 1 });
    expect(second.calls).toBe(0);
    expect(second.stoppedReason).toBe("cap");
  });

  it("reanuda la cola después de cerrar y reabrir el almacén", async () => {
    const document = makeDocument();
    const sections = sectionizeDocument(document);
    const firstNow = () => new Date("2026-12-16T11:00:00.000Z");
    const retryNow = () => new Date("2026-12-16T11:01:00.000Z");

    const first = await runSemanticDocument(document, sections, {
      provider: new FakeLlmProvider(async () => ({
        ok: false,
        error: { code: "sin-conexion", message: "sin red" },
      })),
      now: firstNow,
      dailyCap: 5,
    });
    expect(first.stoppedReason).toBe("paused");
    expect(first.jobs.some((job) => job.status === "queued")).toBe(true);

    resetSemanticStoreForTests();
    const second = await runSemanticDocument(document, sections, {
      provider: providerFor(),
      now: retryNow,
      dailyCap: 5,
    });
    expect(second.stoppedReason).toBe("done");
    expect(second.questions.length).toBeGreaterThan(0);
  });

  it("vacía academia y semántica para Borrar mis datos", async () => {
    const document = makeDocument();
    await syncAcademyContent([document]);
    await runSemanticDocument(document, sectionizeDocument(document), {
      provider: providerFor(),
      now: () => new Date("2026-12-16T10:00:00.000Z"),
    });

    await clearAcademyData();
    await clearSemanticData();

    expect((await loadAcademyData()).concepts).toHaveLength(0);
    expect((await loadSemanticData(document.id)).sections).toHaveLength(0);
    expect((await loadSemanticData(document.id)).jobs).toHaveLength(0);
  });

  it("elimina la semántica al eliminar la fuente", async () => {
    const document = makeDocument();
    await saveDocument(document);
    await saveSections(sectionizeDocument(document));
    expect(await listSections(document.id)).toHaveLength(1);

    await removeDocumentWithData(document.id);

    expect(await listDocuments()).toHaveLength(0);
    expect(await listSections(document.id)).toHaveLength(0);
  });
});

describe("arranque offline con documento sintético", () => {
  it("recupera, formula y corrige sin red después de reabrir el corpus", async () => {
    const document = makeDocument();
    await saveDocument(document);
    resetRagStoreForTests();

    const documents = await listDocuments();
    const index = buildIndex(documents);
    const hits = retrieve(index, "miedo autoridad obediencia");
    expect(hits.length).toBeGreaterThan(0);

    const firstHit = hits[0];
    expect(firstHit).toBeDefined();
    const maieutic = composeFromSource(firstHit!.chunk, FILOSOFIAS[0]!);
    const citation = maieutic.citas[0];
    expect(citation).toBeDefined();

    const question: StudyQuestion = {
      id: "offline-q1",
      conceptId: "offline-c1",
      conceptLabel: "Miedo y autoridad",
      docId: document.id,
      docName: document.name,
      prompt: maieutic.texto,
      citation: citation!,
      referenceTerms: tokenize(citation!.quote),
      sourceChunkId: firstHit!.chunk.id,
      createdAt: "2026-01-01T00:00:00.000Z",
    };

    const evaluation = evaluateAnswer("El miedo a la autoridad organiza la obediencia.", question);
    expect(evaluation.verdict).not.toBe("incorrect");
    expect(evaluation.reasoning).toContain("términos clave");
  });
});
