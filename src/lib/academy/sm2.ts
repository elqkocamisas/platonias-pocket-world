import type { AnswerEvaluation, ReviewState } from "./types";

export function scheduleReview(
  questionId: string,
  previous: ReviewState | undefined,
  quality: number,
  now: Date = new Date(),
): ReviewState {
  const clamped = Math.max(0, Math.min(5, Math.round(quality)));
  const previousEase = previous?.ease ?? 2.5;
  const previousInterval = previous?.intervalDays ?? 0;
  const previousRepetitions = previous?.repetitions ?? 0;

  let repetitions: number;
  let intervalDays: number;

  if (clamped < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    repetitions = previousRepetitions + 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 6;
    else intervalDays = Math.max(1, Math.round(previousInterval * previousEase));
  }

  const ease = Math.max(1.3, previousEase + (0.1 - (5 - clamped) * (0.08 + (5 - clamped) * 0.02)));
  const due = new Date(now.getTime());
  due.setDate(due.getDate() + intervalDays);

  return {
    questionId,
    ease: Number(ease.toFixed(2)),
    intervalDays,
    repetitions,
    dueAt: due.toISOString(),
    lastReviewedAt: now.toISOString(),
    lapses: (previous?.lapses ?? 0) + (clamped < 3 ? 1 : 0),
  };
}

export function isDue(review: ReviewState, now: Date = new Date()): boolean {
  return new Date(review.dueAt).getTime() <= now.getTime();
}

export function qualityFromEvaluation(evaluation: AnswerEvaluation): 0 | 1 | 2 | 3 | 4 | 5 {
  if (evaluation.verdict === "correct") return evaluation.score >= 0.8 ? 5 : 4;
  if (evaluation.verdict === "partial") return evaluation.score >= 0.5 ? 3 : 2;
  return 1;
}
