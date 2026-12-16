import { useCallback, useEffect, useMemo, useState } from "react";

import {
  buildIndex,
  chunkText,
  corpusStats,
  normalizeText,
  type CorpusStats,
  type RagDocument,
  type RagIndex,
} from "./rag";
import { MAX_DOC_CHARS, detectKind, extractTextFromFile, isSupportedFile } from "./rag-files";
import { deleteDocumentSemantics } from "./semantics/store";

const DB_NAME = "lagrange-corpus";
const STORE_NAME = "documents";
const DB_VERSION = 1;
const ENABLED_KEY = "lagrange-corpus-enabled";
export const MAX_DOCUMENTS = 12;

let memoryDocuments: RagDocument[] = [];
let databasePromise: Promise<IDBDatabase> | null = null;

export type UploadStage = "leyendo" | "indexando";

export type UploadState = {
  name: string;
  stage: UploadStage;
};

export type AddFilesResult = {
  added: number;
  errors: string[];
  warnings: string[];
};

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDatabase(): Promise<IDBDatabase> {
  if (!hasIndexedDb()) {
    return Promise.reject(new Error("Este navegador no permite guardar las fuentes."));
  }

  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        databasePromise = null;
        reject(request.error ?? new Error("No se pudo abrir el almacén local del corpus."));
      };
    });
  }

  return databasePromise;
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase();

  return new Promise<T>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode);
    const store = transaction.objectStore(STORE_NAME);
    const request = run(store);
    let result!: T;
    let settled = false;

    const fail = (error: unknown) => {
      if (settled) return;
      settled = true;
      reject(error);
    };

    request.onsuccess = () => {
      result = request.result;
    };
    request.onerror = () =>
      fail(request.error ?? new Error("No se pudo acceder a las fuentes guardadas."));
    transaction.oncomplete = () => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    transaction.onerror = () =>
      fail(transaction.error ?? new Error("No se pudo completar la operación en el corpus."));
    transaction.onabort = () =>
      fail(transaction.error ?? new Error("La operación sobre el corpus se canceló."));
  });
}

function sortDocuments(documents: readonly RagDocument[]): RagDocument[] {
  return [...documents].sort((left, right) => left.addedAt.localeCompare(right.addedAt));
}

export async function listDocuments(): Promise<RagDocument[]> {
  if (!hasIndexedDb()) return sortDocuments(memoryDocuments);

  try {
    const documents = (await withStore("readonly", (store) => store.getAll())) as RagDocument[];
    return sortDocuments(documents);
  } catch {
    return sortDocuments(memoryDocuments);
  }
}

export async function saveDocument(document: RagDocument): Promise<void> {
  if (!hasIndexedDb()) {
    memoryDocuments = [...memoryDocuments.filter((item) => item.id !== document.id), document];
    return;
  }
  await withStore("readwrite", (store) => store.put(document));
}

export async function deleteDocument(id: string): Promise<void> {
  if (!hasIndexedDb()) {
    memoryDocuments = memoryDocuments.filter((document) => document.id !== id);
    return;
  }
  await withStore("readwrite", (store) => store.delete(id));
}

export async function clearDocuments(): Promise<void> {
  if (!hasIndexedDb()) {
    memoryDocuments = [];
    return;
  }
  await withStore("readwrite", (store) => store.clear());
}

export async function removeDocumentWithData(id: string): Promise<void> {
  await deleteDocument(id);
  await deleteDocumentSemantics(id).catch(() => undefined);
}

export function resetRagStoreForTests(): void {
  memoryDocuments = [];
  databasePromise = null;
}

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Error desconocido.";
}

export type RagCorpus = {
  documents: RagDocument[];
  index: RagIndex;
  stats: CorpusStats;
  loading: boolean;
  upload: UploadState | null;
  addFiles: (files: readonly File[]) => Promise<AddFilesResult>;
  remove: (id: string) => Promise<void>;
  clear: () => Promise<void>;
  toggle: (id: string) => Promise<void>;
};

export function useRagCorpus(): RagCorpus {
  const [documents, setDocuments] = useState<RagDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [upload, setUpload] = useState<UploadState | null>(null);

  useEffect(() => {
    let cancelled = false;

    listDocuments()
      .then((stored) => {
        if (!cancelled) setDocuments(stored);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const addFiles = useCallback(
    async (files: readonly File[]): Promise<AddFilesResult> => {
      const errors: string[] = [];
      const warnings: string[] = [];
      const added: RagDocument[] = [];
      const known = new Set(
        documents.map((document) => `${document.name.toLowerCase()}:${document.size}`),
      );

      for (const file of files) {
        const key = `${file.name.toLowerCase()}:${file.size}`;

        if (documents.length + added.length >= MAX_DOCUMENTS) {
          errors.push(
            `Límite de ${MAX_DOCUMENTS} fuentes alcanzado. Elimina alguna antes de añadir otra.`,
          );
          break;
        }
        if (known.has(key)) {
          errors.push(`${file.name}: ya está en el corpus.`);
          continue;
        }
        if (!isSupportedFile(file.name)) {
          errors.push(`${file.name}: formato no admitido.`);
          continue;
        }

        try {
          setUpload({ name: file.name, stage: "leyendo" });
          const extracted = await extractTextFromFile(file);
          setUpload({ name: file.name, stage: "indexando" });

          let text = normalizeText(extracted);
          if (text.length < 200) {
            throw new Error("El archivo tiene muy poco texto para extraer preguntas.");
          }
          if (text.length > MAX_DOC_CHARS) {
            text = text.slice(0, MAX_DOC_CHARS);
            warnings.push(
              `${file.name}: se indexaron los primeros ${MAX_DOC_CHARS.toLocaleString("es")} caracteres.`,
            );
          }

          const pieces = chunkText(text);
          if (pieces.length === 0) {
            throw new Error("No se pudo dividir el texto en fragmentos.");
          }

          const id = newId();
          const document: RagDocument = {
            id,
            name: file.name,
            kind: detectKind(file.name),
            size: file.size,
            chars: text.length,
            addedAt: new Date().toISOString(),
            active: true,
            chunks: pieces.map((piece, index) => ({
              id: `${id}:${index}`,
              docId: id,
              docName: file.name,
              index,
              text: piece,
            })),
          };

          await saveDocument(document);
          known.add(key);
          added.push(document);
        } catch (error) {
          errors.push(`${file.name}: ${messageOf(error)}`);
        }
      }

      setUpload(null);
      if (added.length > 0) {
        setDocuments((current) => sortDocuments([...current, ...added]));
      }

      return { added: added.length, errors, warnings };
    },
    [documents],
  );

  const remove = useCallback(async (id: string) => {
    await removeDocumentWithData(id);
    setDocuments((current) => current.filter((document) => document.id !== id));
  }, []);

  const clear = useCallback(async () => {
    const ids = documents.map((document) => document.id);
    await clearDocuments();
    setDocuments([]);
    await Promise.all(ids.map((id) => deleteDocumentSemantics(id).catch(() => undefined)));
  }, [documents]);

  const toggle = useCallback(
    async (id: string) => {
      const current = documents.find((document) => document.id === id);
      if (!current) return;
      const updated = { ...current, active: !current.active };
      await saveDocument(updated);
      setDocuments((items) => items.map((document) => (document.id === id ? updated : document)));
    },
    [documents],
  );

  const index = useMemo(() => buildIndex(documents), [documents]);
  const stats = useMemo(() => corpusStats(documents), [documents]);

  return { documents, index, stats, loading, upload, addFiles, remove, clear, toggle };
}

export function useCorpusEnabled(): readonly [boolean, (enabled: boolean) => void] {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    try {
      setEnabled(localStorage.getItem(ENABLED_KEY) !== "off");
    } catch {
      setEnabled(true);
    }
  }, []);

  const update = useCallback((value: boolean) => {
    setEnabled(value);
    try {
      localStorage.setItem(ENABLED_KEY, value ? "on" : "off");
    } catch {
      /* la preferencia no es crítica si el navegador bloquea el almacenamiento */
    }
  }, []);

  return [enabled, update] as const;
}
