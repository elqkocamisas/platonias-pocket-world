import type {
  ConceptMastery,
  ExamAttempt,
  ExamBatch,
  ExamStatus,
  LearningState,
  ReviewItem,
  StudySession,
} from "./types";

export const LEARNING_STATE_KEY = "__aprendizaje__";
export const LEARNING_STATE_TITLE = "Progreso de Aprender";
/** Tamaño máximo del progreso que se guarda en la cuenta (caracteres JSON). */
export const LEARNING_STATE_MAX_CHARS = 3_000_000;

export const EMPTY_LEARNING_STATE: LearningState = {
  version: 1,
  profile: { alias: "", createdAt: "", lastSeenAt: "" },
  sessions: [],
  turns: [],
  batches: [],
  questions: [],
  attempts: [],
  reviews: [],
  mastery: [],
  reports: [],
};

function list<T>(value: unknown): T[] {
  return Array.isArray(value)
    ? (value.filter((item) => item && typeof item === "object") as T[])
    : [];
}

export function normalizeLearningState(value: unknown): LearningState {
  if (!value || typeof value !== "object") return EMPTY_LEARNING_STATE;
  const raw = value as Partial<LearningState>;
  return {
    version: 1,
    profile: {
      alias: typeof raw.profile?.alias === "string" ? raw.profile.alias : "",
      createdAt: typeof raw.profile?.createdAt === "string" ? raw.profile.createdAt : "",
      lastSeenAt: typeof raw.profile?.lastSeenAt === "string" ? raw.profile.lastSeenAt : "",
    },
    sessions: list(raw.sessions),
    turns: list(raw.turns),
    batches: list(raw.batches),
    questions: list(raw.questions),
    attempts: list(raw.attempts),
    reviews: list(raw.reviews),
    mastery: list(raw.mastery),
    reports: list(raw.reports),
  };
}

export function hasLearningData(state: LearningState): boolean {
  return (
    state.sessions.length > 0 ||
    state.turns.length > 0 ||
    state.attempts.length > 0 ||
    state.reviews.length > 0 ||
    Boolean(state.profile.alias)
  );
}

const STATUS_RANK: Record<ExamStatus, number> = {
  collecting: 0,
  generating: 1,
  failed: 2,
  ready: 3,
  in_progress: 4,
  completed: 5,
};

function unionBy<T>(
  left: readonly T[],
  right: readonly T[],
  key: (item: T) => string,
  pick: (a: T, b: T) => T,
): T[] {
  const merged = new Map<string, T>();
  for (const item of left) merged.set(key(item), item);
  for (const item of right) {
    const id = key(item);
    const existing = merged.get(id);
    merged.set(id, existing ? pick(existing, item) : item);
  }
  return [...merged.values()];
}

function later(a: string | null | undefined, b: string | null | undefined): number {
  return (a ?? "").localeCompare(b ?? "");
}

function pickSession(a: StudySession, b: StudySession): StudySession {
  if (a.endedAt && !b.endedAt) return a;
  if (b.endedAt && !a.endedAt) return b;
  return a;
}

function pickBatch(a: ExamBatch, b: ExamBatch): ExamBatch {
  const rank = STATUS_RANK[b.status] - STATUS_RANK[a.status];
  if (rank !== 0) return rank > 0 ? b : a;
  return b.turnCount > a.turnCount ? b : a;
}

function pickAttempt(a: ExamAttempt, b: ExamAttempt): ExamAttempt {
  if (a.finishedAt && !b.finishedAt) return a;
  if (b.finishedAt && !a.finishedAt) return b;
  return b.answers.length > a.answers.length ? b : a;
}

function pickReview(a: ReviewItem, b: ReviewItem): ReviewItem {
  return later(b.updatedAt, a.updatedAt) > 0 ? b : a;
}

function pickMastery(a: ConceptMastery, b: ConceptMastery): ConceptMastery {
  if (b.attempts !== a.attempts) return b.attempts > a.attempts ? b : a;
  return later(b.updatedAt, a.updatedAt) > 0 ? b : a;
}

function byDate<T>(items: T[], date: (item: T) => string): T[] {
  return items.sort((left, right) => date(left).localeCompare(date(right)));
}

/**
 * Une el progreso de este dispositivo con el de la cuenta sin perder trabajo:
 * conserva cada elemento por identificador y, si existe en ambos, el más avanzado.
 */
export function mergeLearningStates(local: LearningState, remote: LearningState): LearningState {
  const a = normalizeLearningState(local);
  const b = normalizeLearningState(remote);
  const profile =
    later(b.profile.lastSeenAt, a.profile.lastSeenAt) > 0
      ? { ...b.profile, alias: b.profile.alias || a.profile.alias }
      : { ...a.profile, alias: a.profile.alias || b.profile.alias };
  const createdAt = [a.profile.createdAt, b.profile.createdAt].filter(Boolean).sort()[0] ?? "";

  const batches = byDate(
    unionBy(a.batches, b.batches, (item) => item.id, pickBatch),
    (item) => item.createdAt,
  );
  // Una sesión solo puede tener un bloque abierto; si ambos dispositivos abrieron uno,
  // se conserva el que tiene más intercambios.
  const openBySession = new Map<string, ExamBatch>();
  for (const batch of batches) {
    if (batch.status !== "collecting") continue;
    const current = openBySession.get(batch.sessionId);
    if (!current || batch.turnCount > current.turnCount) openBySession.set(batch.sessionId, batch);
  }
  const cleanBatches = batches.filter(
    (batch) => batch.status !== "collecting" || openBySession.get(batch.sessionId) === batch,
  );

  return {
    version: 1,
    profile: { ...profile, createdAt },
    sessions: byDate(
      unionBy(a.sessions, b.sessions, (item) => item.id, pickSession),
      (item) => item.startedAt,
    ),
    turns: byDate(
      unionBy(
        a.turns,
        b.turns,
        (item) => item.id,
        (x) => x,
      ),
      (item) => item.createdAt,
    ),
    batches: cleanBatches,
    questions: unionBy(
      a.questions,
      b.questions,
      (item) => item.id,
      (x) => x,
    ),
    attempts: byDate(
      unionBy(a.attempts, b.attempts, (item) => item.id, pickAttempt),
      (item) => item.startedAt,
    ),
    reviews: unionBy(a.reviews, b.reviews, (item) => item.questionId, pickReview),
    mastery: unionBy(a.mastery, b.mastery, (item) => item.conceptTag, pickMastery),
    reports: byDate(
      unionBy(
        a.reports,
        b.reports,
        (item) => item.id,
        (x) => x,
      ),
      (item) => item.createdAt,
    ).slice(-20),
  };
}
