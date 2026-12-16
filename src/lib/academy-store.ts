import { useCallback, useEffect, useState } from "react";

import type { RagDocument } from "@/lib/rag";

import { deriveAcademyContent, type AcademyContent } from "@/lib/academy/content";
import type {
  Attempt,
  Concept,
  Gap,
  ReviewState,
  StudyQuestion,
  StudySession,
} from "@/lib/academy/types";

const DB_NAME = "lagrange-academy";
const DB_VERSION = 1;

const STORES = {
  concepts: "concepts",
  questions: "questions",
  attempts: "attempts",
  reviews: "reviews",
  gaps: "gaps",
  sessions: "sessions",
} as const;

type StoreName = (typeof STORES)[keyof typeof STORES];

type StoreRecord = {
  concepts: Concept;
  questions: StudyQuestion;
  attempts: Attempt;
  reviews: ReviewState;
  gaps: Gap;
  sessions: StudySession;
};

const KEY_PATHS: { [K in StoreName]: keyof StoreRecord[K] } = {
  concepts: "id",
  questions: "id",
  attempts: "id",
  reviews: "questionId",
  gaps: "conceptId",
  sessions: "id",
};

export type AcademyData = {
  concepts: Concept[];
  questions: StudyQuestion[];
  attempts: Attempt[];
  reviews: ReviewState[];
  gaps: Gap[];
  sessions: StudySession[];
};

const EMPTY_DATA: AcademyData = {
  concepts: [],
  questions: [],
  attempts: [],
  reviews: [],
  gaps: [],
  sessions: [],
};

const memory: { [K in StoreName]: Map<string, StoreRecord[K]> } = {
  concepts: new Map(),
  questions: new Map(),
  attempts: new Map(),
  reviews: new Map(),
  gaps: new Map(),
  sessions: new Map(),
};

let databasePromise: Promise<IDBDatabase> | null = null;

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined";
}

function keyFor<K extends StoreName>(name: K, value: StoreRecord[K]): string {
  return String(value[KEY_PATHS[name]]);
}

function openDatabase(): Promise<IDBDatabase> {
  if (!hasIndexedDb()) {
    return Promise.reject(new Error("Este navegador no permite guardar el progreso local."));
  }

  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const database = request.result;

        if (!database.objectStoreNames.contains(STORES.concepts)) {
          const store = database.createObjectStore(STORES.concepts, { keyPath: "id" });
          store.createIndex("docId", "docId");
          store.createIndex("normalizedKey", "normalizedKey");
          store.createIndex("createdAt", "createdAt");
        }
        if (!database.objectStoreNames.contains(STORES.questions)) {
          const store = database.createObjectStore(STORES.questions, { keyPath: "id" });
          store.createIndex("conceptId", "conceptId");
          store.createIndex("docId", "docId");
          store.createIndex("createdAt", "createdAt");
        }
        if (!database.objectStoreNames.contains(STORES.attempts)) {
          const store = database.createObjectStore(STORES.attempts, { keyPath: "id" });
          store.createIndex("questionId", "questionId");
          store.createIndex("sessionId", "sessionId");
          store.createIndex("createdAt", "createdAt");
        }
        if (!database.objectStoreNames.contains(STORES.reviews)) {
          const store = database.createObjectStore(STORES.reviews, { keyPath: "questionId" });
          store.createIndex("dueAt", "dueAt");
          store.createIndex("lastReviewedAt", "lastReviewedAt");
        }
        if (!database.objectStoreNames.contains(STORES.gaps)) {
          const store = database.createObjectStore(STORES.gaps, { keyPath: "conceptId" });
          store.createIndex("docId", "docId");
          store.createIndex("priority", "priority");
          store.createIndex("updatedAt", "updatedAt");
        }
        if (!database.objectStoreNames.contains(STORES.sessions)) {
          const store = database.createObjectStore(STORES.sessions, { keyPath: "id" });
          store.createIndex("startedAt", "startedAt");
          store.createIndex("endedAt", "endedAt");
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        databasePromise = null;
        reject(request.error ?? new Error("No se pudo abrir el progreso local."));
      };
      request.onblocked = () => {
        databasePromise = null;
        reject(new Error("Cierra otras pestañas de Lagrange para actualizar el progreso local."));
      };
    });
  }

  return databasePromise;
}

function withStore<K extends StoreName, T>(
  name: K,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest,
): Promise<T> {
  return openDatabase().then(
    (database) =>
      new Promise<T>((resolve, reject) => {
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
          result = request.result as T;
        };
        request.onerror = () =>
          fail(request.error ?? new Error("No se pudo acceder al progreso local."));
        transaction.oncomplete = () => {
          if (settled) return;
          settled = true;
          resolve(result);
        };
        transaction.onerror = () =>
          fail(transaction.error ?? new Error("No se pudo completar la operación local."));
        transaction.onabort = () =>
          fail(transaction.error ?? new Error("La operación local se canceló."));
      }),
  );
}

async function listAll<K extends StoreName>(name: K): Promise<StoreRecord[K][]> {
  if (!hasIndexedDb()) return [...memory[name].values()];
  const values = await withStore<K, StoreRecord[K][]>(name, "readonly", (store) => store.getAll());
  return values;
}

async function putOne<K extends StoreName>(name: K, value: StoreRecord[K]): Promise<void> {
  if (!hasIndexedDb()) {
    memory[name].set(keyFor(name, value), value);
    return;
  }
  await withStore<K, unknown>(name, "readwrite", (store) => store.put(value));
}

async function putMany<K extends StoreName>(
  name: K,
  values: readonly StoreRecord[K][],
): Promise<void> {
  if (values.length === 0) return;
  if (!hasIndexedDb()) {
    for (const value of values) memory[name].set(keyFor(name, value), value);
    return;
  }

  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(name, "readwrite");
    const store = transaction.objectStore(name);
    for (const value of values) store.put(value);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("No se pudo guardar el progreso local."));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("La operación local se canceló."));
  });
}

export async function loadAcademyData(): Promise<AcademyData> {
  const [concepts, questions, attempts, reviews, gaps, sessions] = await Promise.all([
    listAll(STORES.concepts),
    listAll(STORES.questions),
    listAll(STORES.attempts),
    listAll(STORES.reviews),
    listAll(STORES.gaps),
    listAll(STORES.sessions),
  ]);

  return { concepts, questions, attempts, reviews, gaps, sessions };
}

export async function syncAcademyContent(
  documents: readonly RagDocument[],
): Promise<AcademyContent> {
  const content = deriveAcademyContent(documents);
  await Promise.all([
    putMany(STORES.concepts, content.concepts),
    putMany(STORES.questions, content.questions),
  ]);
  return content;
}

export async function saveStudySession(session: StudySession): Promise<void> {
  await putOne(STORES.sessions, session);
}

export async function saveStudyAttempt(input: {
  attempt: Attempt;
  review: ReviewState;
  gap: Gap;
  session: StudySession;
}): Promise<void> {
  if (!hasIndexedDb()) {
    memory.attempts.set(input.attempt.id, input.attempt);
    memory.reviews.set(input.review.questionId, input.review);
    memory.gaps.set(input.gap.conceptId, input.gap);
    memory.sessions.set(input.session.id, input.session);
    return;
  }

  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(
      [STORES.attempts, STORES.reviews, STORES.gaps, STORES.sessions],
      "readwrite",
    );
    transaction.objectStore(STORES.attempts).put(input.attempt);
    transaction.objectStore(STORES.reviews).put(input.review);
    transaction.objectStore(STORES.gaps).put(input.gap);
    transaction.objectStore(STORES.sessions).put(input.session);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("No se pudo guardar el intento."));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("La operación local se canceló."));
  });
}

export type AcademyStore = AcademyData & {
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  recordAttempt: (input: {
    attempt: Attempt;
    review: ReviewState;
    gap: Gap;
    session: StudySession;
  }) => Promise<void>;
  saveSession: (session: StudySession) => Promise<void>;
};

export function useAcademyStore(
  documents: readonly RagDocument[],
  corpusLoading: boolean,
): AcademyStore {
  const [data, setData] = useState<AcademyData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setData(await loadAcademyData());
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo cargar el progreso local.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (corpusLoading) return;
    let cancelled = false;

    const sync = async () => {
      try {
        if (documents.length > 0) await syncAcademyContent(documents);
        const next = await loadAcademyData();
        if (!cancelled) {
          setData(next);
          setError(null);
        }
      } catch (cause) {
        if (!cancelled) {
          setError(
            cause instanceof Error ? cause.message : "No se pudo preparar la academia local.",
          );
        }
      }
    };

    void sync();
    return () => {
      cancelled = true;
    };
  }, [documents, corpusLoading]);

  const recordAttempt = useCallback(
    async (input: { attempt: Attempt; review: ReviewState; gap: Gap; session: StudySession }) => {
      await saveStudyAttempt(input);
      setData(await loadAcademyData());
    },
    [],
  );

  const saveSession = useCallback(async (session: StudySession) => {
    await saveStudySession(session);
  }, []);

  return { ...data, loading, error, refresh, recordAttempt, saveSession };
}

export async function clearAcademyData(): Promise<void> {
  for (const store of Object.values(STORES)) memory[store].clear();
  if (!hasIndexedDb()) return;
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const names = Object.values(STORES);
    const transaction = database.transaction(names, "readwrite");
    for (const name of names) transaction.objectStore(name).clear();
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("No se pudo borrar el progreso local."));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("El borrado del progreso local se canceló."));
  });
}

export function resetAcademyStoreForTests(): void {
  for (const store of Object.values(STORES)) memory[store].clear();
  databasePromise = null;
}
