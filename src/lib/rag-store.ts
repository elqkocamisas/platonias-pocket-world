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
import { useLlmSession } from "./llm/hooks";

const DB_PREFIX = "lagrange-corpus";
const DEFAULT_SCOPE = "local";
const STORE_NAME = "documents";
const DB_VERSION = 1;
const ENABLED_KEY = "lagrange-corpus-enabled";
export const MAX_DOCUMENTS = 12;

const memoryDocuments = new Map<string, RagDocument[]>();
const databasePromises = new Map<string, Promise<IDBDatabase>>();

function databaseName(scope: string): string {
  return scope === DEFAULT_SCOPE ? DB_PREFIX : `${DB_PREFIX}-${scope}`;
}

function memoryFor(scope: string): RagDocument[] {
  return memoryDocuments.get(scope) ?? [];
}

export type UploadStage = "leyendo" | "indexando";

export type UploadState = {
  name: string;
  stage: UploadStage;
};

export type AddFilesResult = {
  added: number;
  documents: RagDocument[];
  errors: string[];
  warnings: string[];
};

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDatabase(scope: string): Promise<IDBDatabase> {
  if (!hasIndexedDb()) {
    return Promise.reject(new Error("Este navegador no permite guardar las fuentes."));
  }

  const existing = databasePromises.get(scope);
  if (existing) return existing;

  const promise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseName(scope), DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      databasePromises.delete(scope);
      reject(request.error ?? new Error("No se pudo abrir el almacén local del corpus."));
    };
  });
  databasePromises.set(scope, promise);
  return promise;
}

async function withStore<T>(
  scope: string,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase(scope);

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

export async function listDocuments(scope = DEFAULT_SCOPE): Promise<RagDocument[]> {
  if (!hasIndexedDb()) return sortDocuments(memoryFor(scope));

  try {
    const documents = (await withStore(scope, "readonly", (store) =>
      store.getAll(),
    )) as RagDocument[];
    return sortDocuments(documents);
  } catch {
    return sortDocuments(memoryFor(scope));
  }
}

export async function saveDocument(document: RagDocument, scope = DEFAULT_SCOPE): Promise<void> {
  if (!hasIndexedDb()) {
    memoryDocuments.set(scope, [
      ...memoryFor(scope).filter((item) => item.id !== document.id),
      document,
    ]);
    return;
  }
  await withStore(scope, "readwrite", (store) => store.put(document));
}

export async function deleteDocument(id: string, scope = DEFAULT_SCOPE): Promise<void> {
  if (!hasIndexedDb()) {
    memoryDocuments.set(
      scope,
      memoryFor(scope).filter((document) => document.id !== id),
    );
    return;
  }
  await withStore(scope, "readwrite", (store) => store.delete(id));
}

export async function clearDocuments(scope = DEFAULT_SCOPE): Promise<void> {
  if (!hasIndexedDb()) {
    memoryDocuments.set(scope, []);
    return;
  }
  await withStore(scope, "readwrite", (store) => store.clear());
}

export async function removeDocumentWithData(id: string, scope = DEFAULT_SCOPE): Promise<void> {
  await deleteDocument(id, scope);
  await deleteDocumentSemantics(id).catch(() => undefined);
}

export function resetRagStoreForTests(): void {
  memoryDocuments.clear();
  databasePromises.clear();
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
  const { session, loading: sessionLoading } = useLlmSession();
  const scope = session?.user.id ?? DEFAULT_SCOPE;
  const [documents, setDocuments] = useState<RagDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [upload, setUpload] = useState<UploadState | null>(null);

  useEffect(() => {
    if (sessionLoading) return;
    let cancelled = false;
    setLoading(true);

    listDocuments(scope)
      .then((stored) => {
        if (!cancelled) setDocuments(stored);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [scope, sessionLoading]);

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

          await saveDocument(document, scope);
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

      return { added: added.length, documents: added, errors, warnings };
    },
    [documents, scope],
  );

  const remove = useCallback(
    async (id: string) => {
      await removeDocumentWithData(id, scope);
      setDocuments((current) => current.filter((document) => document.id !== id));
    },
    [scope],
  );

  const clear = useCallback(async () => {
    const ids = documents.map((document) => document.id);
    await clearDocuments(scope);
    setDocuments([]);
    await Promise.all(ids.map((id) => deleteDocumentSemantics(id).catch(() => undefined)));
  }, [documents, scope]);

  const toggle = useCallback(
    async (id: string) => {
      const current = documents.find((document) => document.id === id);
      if (!current) return;
      const updated = { ...current, active: !current.active };
      await saveDocument(updated, scope);
      setDocuments((items) => items.map((document) => (document.id === id ? updated : document)));
    },
    [documents, scope],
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
