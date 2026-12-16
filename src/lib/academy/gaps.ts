import type { AnswerEvaluation, Gap, StudyQuestion } from "./types";

export function updateGapProfile(
  current: Gap | undefined,
  question: StudyQuestion,
  evaluation: AnswerEvaluation,
  now: Date = new Date(),
): Gap {
  const attempts = (current?.attempts ?? 0) + 1;
  const failures = (current?.failures ?? 0) + (evaluation.verdict === "correct" ? 0 : 1);
  const weight =
    evaluation.verdict === "incorrect" ? 3 : evaluation.verdict === "partial" ? 1.5 : 0;
  const priority = Number(((failures / attempts) * 5 + weight).toFixed(2));
  const timestamp = now.toISOString();

  return {
    conceptId: question.conceptId,
    docId: question.docId,
    label: question.conceptLabel,
    attempts,
    failures,
    priority,
    lastVerdict: evaluation.verdict,
    lastAttemptAt: timestamp,
    updatedAt: timestamp,
  };
}

export function rankGaps(gaps: readonly Gap[]): Gap[] {
  return [...gaps].sort(
    (left, right) =>
      right.priority - left.priority ||
      right.failures - left.failures ||
      right.lastAttemptAt.localeCompare(left.lastAttemptAt),
  );
}
