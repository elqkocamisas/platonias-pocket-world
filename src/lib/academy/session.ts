import type { AnswerEvaluation, StudySession } from "./types";

export function createStudySession(
  id: string,
  questionIds: readonly string[] = [],
  now: Date = new Date(),
): StudySession {
  return {
    id,
    startedAt: now.toISOString(),
    endedAt: null,
    questionIds: [...questionIds],
    attempts: 0,
    correct: 0,
    partial: 0,
    incorrect: 0,
  };
}

export function recordSessionAttempt(
  session: StudySession,
  questionId: string,
  evaluation: AnswerEvaluation,
): StudySession {
  return {
    ...session,
    questionIds: session.questionIds.includes(questionId)
      ? session.questionIds
      : [...session.questionIds, questionId],
    attempts: session.attempts + 1,
    correct: session.correct + (evaluation.verdict === "correct" ? 1 : 0),
    partial: session.partial + (evaluation.verdict === "partial" ? 1 : 0),
    incorrect: session.incorrect + (evaluation.verdict === "incorrect" ? 1 : 0),
  };
}

export function finishStudySession(session: StudySession, now: Date = new Date()): StudySession {
  return { ...session, endedAt: now.toISOString() };
}

export function sessionProgress(session: StudySession, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((session.attempts / total) * 100));
}
