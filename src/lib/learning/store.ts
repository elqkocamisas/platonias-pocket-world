import { buildExamQuestions, questionsForBatch } from "./exam";
import { buildTutorSummary } from "./report";
import type {
  ConceptMastery,
  ExamAnswer,
  ExamAttempt,
  ExamBatch,
  ExamQuestion,
  LearningState,
  ReviewItem,
  StudySession,
  StudyTurn,
  TutorSummary,
} from "./types";
import { EMPTY_LEARNING_STATE, hasLearningData, normalizeLearningState } from "./state";

const ANON_SCOPE = "anon";
const DB_NAME = "lagrange-learning";
const DB_VERSION = 1;
const STORE_NAME = "state";
const STATE_KEY = "learning-state";
const DAY_MS = 24 * 60 * 60 * 1000;
const BOX_DAYS = [1, 3, 7, 14, 30];

function nowIso(): string {
  return new Date().toISOString();
}

export { EMPTY_LEARNING_STATE };

let currentState: LearningState = EMPTY_LEARNING_STATE;
let scope = ANON_SCOPE;
let loadedScope: string | null = null;
let loading: Promise<void> | null = null;
let loadingScope: string | null = null;
const listeners = new Set<() => void>();
const persistListeners = new Set<(scope: string, state: LearningState) => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function subscribeLearning(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Avisa cada vez que el alumno cambia su progreso (para sincronizarlo con la cuenta). */
export function onLearningPersist(
  listener: (scope: string, state: LearningState) => void,
): () => void {
  persistListeners.add(listener);
  return () => persistListeners.delete(listener);
}

export function getLearningSnapshot(): LearningState {
  return currentState;
}

export function getLearningServerSnapshot(): LearningState {
  return EMPTY_LEARNING_STATE;
}

export function getLearningScope(): string {
  return scope;
}

function keyFor(target: string): string {
  return target === ANON_SCOPE ? STATE_KEY : `${STATE_KEY}:${target}`;
}

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("No se pudo abrir el progreso."));
  });
}

const normalize = normalizeLearningState;

async function readStoredState(key: string): Promise<LearningState> {
  if (!hasIndexedDb()) return EMPTY_LEARNING_STATE;
  try {
    const database = await openDatabase();
    return await new Promise<LearningState>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(key);
      request.onsuccess = () => resolve(normalize(request.result));
      request.onerror = () => reject(request.error ?? new Error("No se pudo leer el progreso."));
    });
  } catch {
    return EMPTY_LEARNING_STATE;
  }
}

async function writeStoredState(key: string, state: LearningState | null): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    const database = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      if (state) store.put(state, key);
      else store.delete(key);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () =>
        reject(transaction.error ?? new Error("No se pudo guardar el progreso."));
    });
  } catch {
    /* el estado en memoria sigue disponible aunque el navegador bloquee IndexedDB */
  }
}

export async function ensureLearningLoaded(): Promise<void> {
  if (loadedScope === scope) return;
  const target = scope;
  if (!loading || loadingScope !== target) {
    loadingScope = target;
    loading = (async () => {
      let stored = await readStoredState(keyFor(target));
      if (target !== ANON_SCOPE && !hasLearningData(stored)) {
        // El progreso hecho antes de iniciar sesión pasa a la cuenta que entra,
        // y deja de estar disponible para otras personas en este dispositivo.
        const anonymous = await readStoredState(keyFor(ANON_SCOPE));
        if (hasLearningData(anonymous)) {
          stored = anonymous;
          await writeStoredState(keyFor(target), anonymous);
          await writeStoredState(keyFor(ANON_SCOPE), null);
        }
      }
      if (scope !== target) return;
      currentState = stored;
      loadedScope = target;
      emit();
    })();
  }
  await loading;
}

/** Cambia el espacio de progreso al de la cuenta indicada (o al anónimo). */
export async function setLearningScope(userId: string | null): Promise<void> {
  const next = userId ?? ANON_SCOPE;
  if (next !== scope) {
    scope = next;
    loadedScope = null;
    currentState = EMPTY_LEARNING_STATE;
    emit();
  }
  await ensureLearningLoaded();
}

/** Sustituye el progreso local (tras unirlo con el de la cuenta) sin avisar de nuevos cambios. */
export async function replaceLearningState(target: string, state: LearningState): Promise<void> {
  if (target !== scope) return;
  currentState = normalizeLearningState(state);
  emit();
  await writeStoredState(keyFor(target), currentState);
}

/** Borra el progreso local de la cuenta indicada. */
export async function clearLocalLearningState(userId: string | null): Promise<void> {
  const target = userId ?? ANON_SCOPE;
  await writeStoredState(keyFor(target), null);
  if (target === scope) {
    currentState = EMPTY_LEARNING_STATE;
    loadedScope = target;
    emit();
  }
}

export function resetLearningStoreForTests(): void {
  currentState = EMPTY_LEARNING_STATE;
  scope = ANON_SCOPE;
  loadedScope = null;
  loading = null;
  loadingScope = null;
  emit();
}

function newId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function mutate<T>(
  updater: (state: LearningState) => { next: LearningState; result: T },
): Promise<T> {
  await ensureLearningLoaded();
  const target = scope;
  const { next, result } = updater(currentState);
  if (next === currentState) return result;
  currentState = next;
  emit();
  await writeStoredState(keyFor(target), next);
  for (const listener of persistListeners) listener(target, next);
  return result;
}

export async function saveLearningAlias(alias: string): Promise<void> {
  await mutate((state) => {
    const now = nowIso();
    return {
      next: {
        ...state,
        profile: {
          alias: alias.trim().slice(0, 40),
          createdAt: state.profile.createdAt || now,
          lastSeenAt: now,
        },
      },
      result: undefined,
    };
  });
}

export async function touchLearningProfile(): Promise<void> {
  await mutate((state) => ({
    next: {
      ...state,
      profile: {
        ...state.profile,
        createdAt: state.profile.createdAt || nowIso(),
        lastSeenAt: nowIso(),
      },
    },
    result: undefined,
  }));
}

export async function ensureLearningSession(input: {
  documentId: string;
  documentName: string;
  materia?: string;
}): Promise<StudySession> {
  return mutate((state) => {
    const existing = [...state.sessions]
      .reverse()
      .find((session) => session.documentId === input.documentId && !session.endedAt);
    if (existing) return { next: state, result: existing };

    const session: StudySession = {
      id: newId("session"),
      documentId: input.documentId,
      documentName: input.documentName,
      materia: input.materia?.trim() || "General",
      startedAt: nowIso(),
      endedAt: null,
    };
    return {
      next: { ...state, sessions: [...state.sessions, session] },
      result: session,
    };
  });
}

export type RecordTurnInput = {
  sessionId: string;
  question: string;
  answer: string;
  sourceDocName?: string | null;
  sourceQuote?: string | null;
  sourceChunkIds?: string[];
  conceptTags?: string[];
};

export type RecordTurnResult = {
  turn: StudyTurn;
  batch: ExamBatch;
  turnsInBatch: number;
  readyBatchId: string | null;
};

export async function recordLearningTurn(input: RecordTurnInput): Promise<RecordTurnResult> {
  return mutate((state) => {
    const session = state.sessions.find((item) => item.id === input.sessionId);
    if (!session) throw new Error("La sesión de estudio no existe.");

    const position = state.turns.filter((turn) => turn.sessionId === session.id).length + 1;
    const turn: StudyTurn = {
      id: newId("turn"),
      sessionId: session.id,
      position,
      question: input.question.trim(),
      answer: input.answer.trim(),
      sourceDocName: input.sourceDocName?.trim() || null,
      sourceQuote: input.sourceQuote?.trim() || null,
      sourceChunkIds: [...new Set(input.sourceChunkIds ?? [])],
      conceptTags: [...new Set(input.conceptTags ?? ["General"])].slice(0, 4),
      createdAt: nowIso(),
      synced: false,
    };

    let batches = [...state.batches];
    let batch = [...batches]
      .reverse()
      .find((item) => item.sessionId === session.id && item.status === "collecting");
    if (!batch) {
      batch = {
        id: newId("batch"),
        sessionId: session.id,
        materia: session.materia,
        status: "collecting",
        turnCount: 0,
        createdAt: nowIso(),
        generatedAt: null,
        error: null,
      };
      batches.push(batch);
    }

    const turnsInBatch = batch.turnCount + 1;
    let questions = state.questions;
    let readyBatchId: string | null = null;
    const sessionTurns = [...state.turns, turn].filter((item) => item.sessionId === session.id);

    if (turnsInBatch >= 40) {
      try {
        const generated = buildExamQuestions(sessionTurns.slice(-40), batch.id);
        questions = [...questions, ...generated];
        readyBatchId = batch.id;
        batches = batches.map((item) =>
          item.id === batch?.id
            ? {
                ...item,
                status: "ready",
                turnCount: turnsInBatch,
                generatedAt: nowIso(),
                error: null,
              }
            : item,
        );
      } catch (error) {
        batches = batches.map((item) =>
          item.id === batch?.id
            ? {
                ...item,
                status: "failed",
                turnCount: turnsInBatch,
                error: error instanceof Error ? error.message : "No se pudo preparar el examen.",
              }
            : item,
        );
      }
    } else {
      batches = batches.map((item) =>
        item.id === batch?.id ? { ...item, turnCount: turnsInBatch } : item,
      );
    }

    const updatedBatch = batches.find((item) => item.id === batch?.id) ?? batch;
    return {
      next: {
        ...state,
        turns: [...state.turns, turn],
        batches,
        questions,
      },
      result: { turn, batch: updatedBatch, turnsInBatch, readyBatchId },
    };
  });
}

export async function startLearningAttempt(batchId: string): Promise<ExamAttempt> {
  return mutate((state) => {
    const existing = state.attempts.find(
      (attempt) => attempt.batchId === batchId && !attempt.finishedAt,
    );
    if (existing) return { next: state, result: existing };

    const batch = state.batches.find((item) => item.id === batchId);
    if (!batch || (batch.status !== "ready" && batch.status !== "in_progress")) {
      throw new Error("El examen todavía no está listo.");
    }

    const attempt: ExamAttempt = {
      id: newId("attempt"),
      batchId,
      startedAt: nowIso(),
      finishedAt: null,
      score: 0,
      total: questionsForBatch(state.questions, batchId).length,
      answers: [],
      synced: false,
    };
    return {
      next: {
        ...state,
        attempts: [...state.attempts, attempt],
        batches: state.batches.map((item) =>
          item.id === batchId ? { ...item, status: "in_progress" } : item,
        ),
      },
      result: attempt,
    };
  });
}

export async function saveLearningAnswer(attemptId: string, answer: ExamAnswer): Promise<void> {
  await mutate((state) => ({
    next: {
      ...state,
      attempts: state.attempts.map((attempt) => {
        if (attempt.id !== attemptId || attempt.finishedAt) return attempt;
        const answers = [
          ...attempt.answers.filter((item) => item.questionId !== answer.questionId),
          answer,
        ];
        return { ...attempt, answers };
      }),
    },
    result: undefined,
  }));
}

function nextReviewDate(box: number, from = new Date()): string {
  const days = BOX_DAYS[Math.max(0, Math.min(BOX_DAYS.length - 1, box - 1))] ?? 1;
  return new Date(from.getTime() + days * DAY_MS).toISOString();
}

function masteryFor(
  mastery: readonly ConceptMastery[],
  conceptTag: string,
  isCorrect: boolean,
): ConceptMastery[] {
  const existing = mastery.find((item) => item.conceptTag === conceptTag);
  if (!existing) {
    return [
      ...mastery,
      {
        conceptTag,
        attempts: 1,
        correct: isCorrect ? 1 : 0,
        mastery: isCorrect ? 1 : 0,
        updatedAt: nowIso(),
      },
    ];
  }
  const attempts = existing.attempts + 1;
  const correct = existing.correct + (isCorrect ? 1 : 0);
  return mastery.map((item) =>
    item.conceptTag === conceptTag
      ? { ...item, attempts, correct, mastery: correct / attempts, updatedAt: nowIso() }
      : item,
  );
}

export type FinishAttemptResult = {
  attempt: ExamAttempt;
  summary: TutorSummary;
};

export async function finishLearningAttempt(
  attemptId: string,
  answers?: ExamAnswer[],
): Promise<FinishAttemptResult> {
  return mutate((state) => {
    const attempt = state.attempts.find((item) => item.id === attemptId);
    if (!attempt) throw new Error("El intento no existe.");
    if (attempt.finishedAt) {
      return { next: state, result: { attempt, summary: buildTutorSummary(state) } };
    }

    const questions = questionsForBatch(state.questions, attempt.batchId);
    const finalAnswers = (answers ?? attempt.answers).filter((answer) =>
      questions.some((question) => question.id === answer.questionId),
    );
    const score = finalAnswers.filter((answer) => answer.isCorrect).length;
    const finishedAttempt: ExamAttempt = {
      ...attempt,
      answers: finalAnswers,
      score,
      total: questions.length,
      finishedAt: nowIso(),
      synced: false,
    };

    const existingReviews = new Map(state.reviews.map((item) => [item.questionId, item]));
    let reviews = [...state.reviews];
    let mastery = [...state.mastery];
    for (const answer of finalAnswers) {
      const question = questions.find((item) => item.id === answer.questionId);
      if (!question) continue;
      mastery = masteryFor(mastery, question.conceptTag, answer.isCorrect);
      if (!answer.isCorrect) {
        const previous = existingReviews.get(question.id);
        const review: ReviewItem = {
          id: previous?.id ?? newId("review"),
          questionId: question.id,
          batchId: attempt.batchId,
          reason: "failed",
          nextReviewAt: nowIso(),
          box: 1,
          createdAt: previous?.createdAt ?? nowIso(),
          updatedAt: nowIso(),
          lastResult: previous?.lastResult ?? null,
        };
        reviews = [...reviews.filter((item) => item.questionId !== question.id), review];
      }
    }

    const batch = state.batches.find((item) => item.id === attempt.batchId);
    const hasCollecting = state.batches.some(
      (item) => item.sessionId === batch?.sessionId && item.status === "collecting",
    );
    const nextBatch: ExamBatch | null =
      hasCollecting || !batch
        ? null
        : {
            id: newId("batch"),
            sessionId: batch.sessionId,
            materia: batch.materia,
            status: "collecting",
            turnCount: 0,
            createdAt: nowIso(),
            generatedAt: null,
            error: null,
          };

    const partial: LearningState = {
      ...state,
      attempts: state.attempts.map((item) => (item.id === attemptId ? finishedAttempt : item)),
      batches: [
        ...state.batches.map((item) =>
          item.id === attempt.batchId ? { ...item, status: "completed" as const } : item,
        ),
        ...(nextBatch ? [nextBatch] : []),
      ],
      reviews,
      mastery,
    };
    const summary = buildTutorSummary(partial);
    const next: LearningState = {
      ...partial,
      reports: [
        ...state.reports,
        { id: newId("report"), period: "7d", summary, createdAt: nowIso() },
      ].slice(-20),
    };
    return { next, result: { attempt: finishedAttempt, summary } };
  });
}

export async function markQuestionDoubtful(questionId: string): Promise<void> {
  await mutate((state) => {
    const question = state.questions.find((item) => item.id === questionId);
    if (!question) return { next: state, result: undefined };
    const existing = state.reviews.find((item) => item.questionId === questionId);
    const review: ReviewItem = {
      id: existing?.id ?? newId("review"),
      questionId,
      batchId: question.batchId,
      reason: "doubtful",
      nextReviewAt: nowIso(),
      box: 1,
      createdAt: existing?.createdAt ?? nowIso(),
      updatedAt: nowIso(),
      lastResult: existing?.lastResult ?? null,
    };
    return {
      next: {
        ...state,
        reviews: [...state.reviews.filter((item) => item.questionId !== questionId), review],
      },
      result: undefined,
    };
  });
}

export type ReviewAnswerResult = {
  correct: boolean;
  chosenIndex: 0 | 1 | 2;
  question: ExamQuestion;
  review: ReviewItem;
};

export async function answerReviewItem(
  reviewId: string,
  chosenIndex: 0 | 1 | 2,
): Promise<ReviewAnswerResult> {
  return mutate((state) => {
    const review = state.reviews.find((item) => item.id === reviewId);
    if (!review) throw new Error("La pregunta de repaso no existe.");
    const question = state.questions.find((item) => item.id === review.questionId);
    if (!question) throw new Error("La pregunta original ya no está disponible.");
    const correct = question.correctIndex === chosenIndex;
    const box = correct ? Math.min(5, review.box + 1) : 1;
    const updatedReview: ReviewItem = {
      ...review,
      reason: correct ? review.reason : "failed",
      box,
      nextReviewAt: nextReviewDate(box),
      updatedAt: nowIso(),
      lastResult: correct ? "correct" : "incorrect",
    };
    const mastery = masteryFor(state.mastery, question.conceptTag, correct);
    return {
      next: {
        ...state,
        reviews: state.reviews.map((item) => (item.id === reviewId ? updatedReview : item)),
        mastery,
      },
      result: { correct, chosenIndex, question, review: updatedReview },
    };
  });
}

export function dueReviewItems(state: LearningState, now = new Date()): ReviewItem[] {
  return state.reviews
    .filter((review) => new Date(review.nextReviewAt).getTime() <= now.getTime())
    .sort((left, right) => left.nextReviewAt.localeCompare(right.nextReviewAt));
}

export function questionForReview(
  state: LearningState,
  review: ReviewItem,
): ExamQuestion | undefined {
  return state.questions.find((question) => question.id === review.questionId);
}

export function latestSessionFor(
  state: LearningState,
  documentId?: string,
): StudySession | undefined {
  return [...state.sessions]
    .reverse()
    .find((session) => !documentId || session.documentId === documentId);
}

export function collectingBatchFor(state: LearningState, sessionId: string): ExamBatch | undefined {
  return [...state.batches]
    .reverse()
    .find((batch) => batch.sessionId === sessionId && batch.status === "collecting");
}

export function readyBatch(state: LearningState): ExamBatch | undefined {
  return [...state.batches].reverse().find((batch) => batch.status === "ready");
}

export function latestAttemptFor(state: LearningState, batchId: string): ExamAttempt | undefined {
  return [...state.attempts].reverse().find((attempt) => attempt.batchId === batchId);
}
