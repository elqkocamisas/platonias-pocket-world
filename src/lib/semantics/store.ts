import { useCallback, useEffect, useState } from "react";

import {
  SEMANTICS_DB_VERSION,
  type DocumentSection,
  type SemanticConcept,
  type SemanticData,
  type SemanticJob,
  type SemanticQuestion,
} from "./types";

const DB_NAME = "lagrange-semantics";
const STORES = {
  sections: "sections",
  concepts: "concepts",
  questions: "questions",
  jobs: "jobs",
  meta: "meta",
} as const;

type StoreName = (typeof STORES)[keyof typeof STORES];
type StoreRecord = {
  sections: DocumentSection;
  concepts: SemanticConcept;
  questions: SemanticQuestion;
  jobs: SemanticJob;
  meta: { key: string; value: string };
};

const KEY_PATHS: { [K in StoreName]: keyof StoreRecord[K] } = {
  sections: "id",
  concepts: "id",
  questions: "id",
  jobs: "id",
  meta: "key",
};

const EMPTY: SemanticData = { sections: [], concepts: [], questions: [], jobs: [] };
const memory: { [K in StoreName]: Map<string, StoreRecord[K]> } = {
  sections: new Map(),
  concepts: new Map(),
  questions: new Map(),
  jobs: new Map(),
  meta: new Map(),
};

let databasePromise: Promise<IDBDatabase> | null = null;

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDatabase(): Promise<IDBDatabase> {
  if (!hasIndexedDb()) return Promise.reject(new Error("Sin IndexedDB."));
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, SEMANTICS_DB_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORES.sections)) {
          const store = database.createObjectStore(STORES.sections, { keyPath: "id" });
          store.createIndex("docId", "docId");
          store.createIndex("index", "index");
        }
        if (!database.objectStoreNames.contains(STORES.concepts)) {
          const store = database.createObjectStore(STORES.concepts, { keyPath: "id" });
          store.createIndex("docId", "docId");
          store.createIndex("sectionId", "sectionId");
          store.createIndex("normalizedKey", "normalizedKey");
        }
        if (!database.objectStoreNames.contains(STORES.questions)) {
          const store = database.createObjectStore(STORES.questions, { keyPath: "id" });
          store.createIndex("docId", "docId");
          store.createIndex("conceptId", "conceptId");
          store.createIndex("sectionId", "sectionId");
        }
        if (!database.objectStoreNames.contains(STORES.jobs)) {
          const store = database.createObjectStore(STORES.jobs, { keyPath: "id" });
          store.createIndex("docId", "docId");
          store.createIndex("status", "status");
          store.createIndex("nextRunAt", "nextRunAt");
        }
        if (!database.objectStoreNames.contains(STORES.meta)) {
          database.createObjectStore(STORES.meta, { keyPath: "key" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        databasePromise = null;
        reject(request.error ?? new Error("No se pudo abrir el almacén semántico."));
      };
    });
  }
  return databasePromise;
}

async function withStore<T>(
  name: StoreName,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase();
  return new Promise<T>((resolve, reject) => {
    const transaction = database.transaction(name, mode);
    const store = transaction.objectStore(name);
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
      fail(request.error ?? new Error("No se pudo acceder al almacén semántico."));
    transaction.oncomplete = () => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    transaction.onerror = () =>
      fail(transaction.error ?? new Error("No se pudo completar la operación semántica."));
    transaction.onabort = () =>
      fail(transaction.error ?? new Error("La operación semántica se canceló."));
  });
}

async function readAll<K extends StoreName>(name: K): Promise<StoreRecord[K][]> {
  if (!hasIndexedDb()) return [...memory[name].values()] as StoreRecord[K][];
  try {
    return (await withStore(name, "readonly", (store) => store.getAll())) as StoreRecord[K][];
  } catch {
    return [...memory[name].values()] as StoreRecord[K][];
  }
}

async function put<K extends StoreName>(name: K, value: StoreRecord[K]): Promise<void> {
  if (!hasIndexedDb()) {
    memory[name].set(String(value[KEY_PATHS[name]]), value);
    return;
  }
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(name, "readwrite");
    transaction.objectStore(name).put(value);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("No se pudo guardar."));
  });
}

export async function listSections(docId?: string): Promise<DocumentSection[]> {
  const all = await readAll("sections");
  return all
    .filter((section) => !docId || section.docId === docId)
    .sort((a, b) => a.index - b.index);
}

export async function saveSections(sections: readonly DocumentSection[]): Promise<void> {
  for (const section of sections) await put("sections", section);
}

export async function listConcepts(docId?: string): Promise<SemanticConcept[]> {
  const all = await readAll("concepts");
  return all
    .filter((concept) => !docId || concept.docId === docId)
    .sort((a, b) => a.sectionIndex - b.sectionIndex);
}

export async function saveConcepts(concepts: readonly SemanticConcept[]): Promise<void> {
  for (const concept of concepts) await put("concepts", concept);
}

export async function listQuestions(docId?: string): Promise<SemanticQuestion[]> {
  const all = await readAll("questions");
  return all
    .filter((question) => !docId || question.docId === docId)
    .sort((a, b) => a.sectionIndex - b.sectionIndex);
}

export async function saveQuestions(questions: readonly SemanticQuestion[]): Promise<void> {
  for (const question of questions) await put("questions", question);
}

export async function listJobs(docId?: string): Promise<SemanticJob[]> {
  const all = await readAll("jobs");
  return all
    .filter((job) => !docId || job.docId === docId)
    .sort((a, b) => a.sectionIndex - b.sectionIndex || a.kind.localeCompare(b.kind));
}

export async function saveJob(job: SemanticJob): Promise<void> {
  await put("jobs", job);
}

export async function saveJobs(jobs: readonly SemanticJob[]): Promise<void> {
  for (const job of jobs) await put("jobs", job);
}

export async function deleteDocumentSemantics(docId: string): Promise<void> {
  for (const values of Object.values(memory) as Array<Map<string, StoreRecord[StoreName]>>) {
    for (const [key, value] of values) {
      if ("docId" in value && value.docId === docId) values.delete(key);
    }
  }
  if (!hasIndexedDb()) return;
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(
      [STORES.sections, STORES.concepts, STORES.questions, STORES.jobs],
      "readwrite",
    );
    for (const name of [STORES.sections, STORES.concepts, STORES.questions, STORES.jobs]) {
      const request = transaction.objectStore(name).openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        if (cursor.value?.docId === docId) cursor.delete();
        cursor.continue();
      };
    }
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("No se pudo borrar la semántica."));
  });
}

export async function clearSemanticData(): Promise<void> {
  for (const store of Object.values(memory)) store.clear();
  if (!hasIndexedDb()) return;
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const names = Object.values(STORES);
    const transaction = database.transaction(names, "readwrite");
    for (const name of names) transaction.objectStore(name).clear();
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("No se pudo borrar la semántica local."));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("El borrado de la semántica se canceló."));
  });
}

export async function getMeta(key: string): Promise<string | null> {
  const all = await readAll("meta");
  return all.find((item) => item.key === key)?.value ?? null;
}

export async function setMeta(key: string, value: string): Promise<void> {
  await put("meta", { key, value });
}

export async function loadSemanticData(docId?: string): Promise<SemanticData> {
  const [sections, concepts, questions, jobs] = await Promise.all([
    listSections(docId),
    listConcepts(docId),
    listQuestions(docId),
    listJobs(docId),
  ]);
  return { sections, concepts, questions, jobs };
}

export function resetSemanticStoreForTests(): void {
  for (const store of Object.values(memory)) store.clear();
  databasePromise = null;
}

export function useSemanticData(docId: string | null | undefined) {
  const [data, setData] = useState<SemanticData>(EMPTY);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setData(await loadSemanticData(docId ?? undefined));
    } finally {
      setLoading(false);
    }
  }, [docId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void loadSemanticData(docId ?? undefined)
      .then((next) => {
        if (active) setData(next);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [docId]);

  return { data, loading, refresh };
}
